package com.sseolmae;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.sseolmae.payment.TossGateway;
import com.sseolmae.reservation.*;
import java.time.OffsetDateTime;
import java.util.UUID;
import java.util.concurrent.*;
import org.junit.jupiter.api.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.*;
import org.springframework.test.web.servlet.request.RequestPostProcessor;

@SpringBootTest(properties = {"spring.datasource.url=jdbc:h2:mem:flow;DB_CLOSE_DELAY=-1"})
@AutoConfigureMockMvc
class BookingFlowTest {
  @Autowired MockMvc mvc;
  @Autowired ObjectMapper json;
  @Autowired JdbcTemplate db;
  @MockitoBean TossGateway toss;
  @MockitoBean CheckoutMode checkoutMode;
  @MockitoBean com.sseolmae.ops.Staff staff;
  private UUID slot;
  private UUID packageId;

  @BeforeEach
  void prepare() {
    slot = UUID.randomUUID();
    packageId = UUID.randomUUID();
    db.update("INSERT INTO ticket_package VALUES (?,?,?,?,?,?)", packageId, "기본 테스트 패키지", "MEDIA_ART", 12000, 12000, true);
    db.update(
        "INSERT INTO visit_slot(id,ticket_type,starts_at,capacity,price) VALUES(?,?,?,?,?)",
        slot,
        "MEDIA_ART",
        OffsetDateTime.now().plusDays(1),
        2,
        12000);
  }

  private RequestPostProcessor user(String id) {
    return oauth2Login().attributes(a -> a.put("sub", id));
  }

  private String payload(UUID requestId) throws Exception {
    return json.writeValueAsString(new ReservationRequest(slot, requestId, 1, 1, packageId, 24000));
  }

  private UUID reserve(String subject, String input) throws Exception {
    var response =
        mvc.perform(
                post("/api/reservations")
                    .with(user(subject))
                    .with(csrf())
                    .contentType("application/json")
                    .content(input))
            .andExpect(status().isCreated())
            .andReturn();
    return UUID.fromString(
        json.readTree(response.getResponse().getContentAsString()).get("id").asText());
  }

  @Test
  void onlySignedInVisitorsCanFetchBookingSlots() throws Exception {
    mvc.perform(get("/api/slots")).andExpect(status().isUnauthorized());
    mvc.perform(get("/api/slots").with(user("slot-reader")))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$").isArray());
    mvc.perform(get("/api/packages")).andExpect(status().isOk());
  }

  @Test
  void demoPackageUsesServerPriceAndKeepsPurchasedName() throws Exception {
    when(checkoutMode.demo()).thenReturn(true);
    UUID offer = UUID.randomUUID();
    db.update("INSERT INTO ticket_package VALUES (?,?,?,?,?,?)", offer, "테스트 패키지", "MEDIA_ART", 13000, 10000, true);
    UUID requestId = UUID.randomUUID();
    String stale = json.writeValueAsString(new ReservationRequest(slot, requestId, 1, 1, offer, 22000));
    mvc.perform(post("/api/reservations").with(user("package-buyer")).with(csrf())
        .contentType("application/json").content(stale)).andExpect(status().isConflict());

    String current = json.writeValueAsString(new ReservationRequest(slot, requestId, 1, 1, offer, 23000));
    UUID id = reserve("package-buyer", current);
    db.update("UPDATE ticket_package SET name=?,adult_price=?,active=FALSE WHERE id=?", "변경된 패키지", 15000, offer);
    assertEquals(id, reserve("package-buyer", current));
    mvc.perform(get("/api/reservations/" + id).with(user("package-buyer")))
        .andExpect(jsonPath("$.packageName").value("테스트 패키지"))
        .andExpect(jsonPath("$.amount").value(23000))
        .andExpect(jsonPath("$.status").value("CONFIRMED"))
        .andExpect(jsonPath("$.demoBooking").value(true));
    mvc.perform(post("/api/payments/" + id + "/refund").with(user("package-buyer")).with(csrf()))
        .andExpect(status().isConflict());
    assertEquals(0, db.queryForObject("SELECT COUNT(*) FROM payment WHERE booking_id=?", Integer.class, id));
    verifyNoInteractions(toss);
  }

  @Test
  void accessValidationAndInventory() throws Exception {
    mvc.perform(get("/api/session"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.csrf").isString());
    mvc.perform(get("/api/reservations")).andExpect(status().isUnauthorized());
    String input = payload(UUID.randomUUID());
    mvc.perform(
            post("/api/reservations")
                .with(user("u1"))
                .contentType("application/json")
                .content(input))
        .andExpect(status().isForbidden());
    UUID id = reserve("u1", input);
    assertEquals(id, reserve("u1", input));
    mvc.perform(get("/api/reservations/" + id).with(user("u2"))).andExpect(status().isNotFound());
    mvc.perform(
            post("/api/reservations")
                .with(user("u2"))
                .with(csrf())
                .contentType("application/json")
                .content(payload(UUID.randomUUID())))
        .andExpect(status().isConflict());
    mvc.perform(delete("/api/reservations/" + id).with(user("u1")).with(csrf()))
        .andExpect(status().isNoContent());
    reserve("u2", payload(UUID.randomUUID()));
  }

  @Test
  void confirmsOnlyOnceAndChecksAmount() throws Exception {
    UUID id = reserve("buyer", payload(UUID.randomUUID()));
    var key = "test-" + id;
    var body =
        json.createObjectNode()
            .put("orderId", id.toString())
            .put("paymentKey", key)
            .put("amount", 1);
    mvc.perform(
            post("/api/payments/confirm")
                .with(user("buyer"))
                .with(csrf())
                .contentType("application/json")
                .content(body.toString()))
        .andExpect(status().isBadRequest());
    when(toss.confirm(id, key, 24000))
        .thenReturn(
            new TossGateway.Result(key, id.toString(), 24000, "DONE", OffsetDateTime.now(), "KRW", 24000));
    body.put("amount", 24000);
    for (int i = 0; i < 2; i++)
      mvc.perform(
              post("/api/payments/confirm")
                  .with(user("buyer"))
                  .with(csrf())
                  .contentType("application/json")
                  .content(body.toString()))
          .andExpect(status().isOk())
          .andExpect(jsonPath("$.status").value("CONFIRMED"));
    verify(toss, times(1)).confirm(id, key, 24000);
  }

  @Test
  void expiredHoldCanBeResold() throws Exception {
    UUID expired = reserve("old", payload(UUID.randomUUID()));
    db.update(
        "UPDATE booking SET expires_at=? WHERE id=?",
        OffsetDateTime.now().minusMinutes(1),
        expired);
    mvc.perform(get("/api/reservations/" + expired).with(user("old")))
        .andExpect(jsonPath("$.status").value("EXPIRED"));
    reserve("new", payload(UUID.randomUUID()));
  }

  @Test
  void concurrentCustomersCannotTakeSameLastSeats() throws Exception {
    var start = new CountDownLatch(1);
    try (var pool = Executors.newFixedThreadPool(2)) {
      Callable<Integer> attempt =
          () -> {
            start.await();
            return mvc.perform(
                    post("/api/reservations")
                        .with(user(UUID.randomUUID().toString()))
                        .with(csrf())
                        .contentType("application/json")
                        .content(payload(UUID.randomUUID())))
                .andReturn()
                .getResponse()
                .getStatus();
          };
      var first = pool.submit(attempt);
      var second = pool.submit(attempt);
      start.countDown();
      assertEquals(java.util.Set.of(201, 409), java.util.Set.of(first.get(), second.get()));
    }
  }

  @Test
  void uncertainApprovalCanBeRecoveredWithoutReleasingSeats() throws Exception {
    UUID id = reserve("interrupted", payload(UUID.randomUUID()));
    var key = "recovery-" + id;
    var body =
        json.createObjectNode()
            .put("orderId", id.toString())
            .put("paymentKey", key)
            .put("amount", 24000);
    when(toss.confirm(id, key, 24000))
        .thenThrow(new org.springframework.web.client.ResourceAccessException("timeout"))
        .thenReturn(
            new TossGateway.Result(key, id.toString(), 24000, "DONE", OffsetDateTime.now(), "KRW", 24000));
    mvc.perform(
            post("/api/payments/confirm")
                .with(user("interrupted"))
                .with(csrf())
                .contentType("application/json")
                .content(body.toString()))
        .andExpect(status().isBadGateway());
    mvc.perform(get("/api/reservations/" + id).with(user("interrupted")))
        .andExpect(jsonPath("$.status").value("PROCESSING"));
    mvc.perform(post("/api/payments/" + id + "/retry").with(user("interrupted")).with(csrf()))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.status").value("CONFIRMED"));
  }

  @Test
  void rejectedPaymentReleasesSeats() throws Exception {
    UUID id = reserve("declined", payload(UUID.randomUUID()));
    var key = "decline-" + id;
    when(toss.confirm(id, key, 24000))
        .thenReturn(new TossGateway.Result(key, id.toString(), 24000, "ABORTED", null,null,null));
    var body =
        json.createObjectNode()
            .put("orderId", id.toString())
            .put("paymentKey", key)
            .put("amount", 24000);
    mvc.perform(
            post("/api/payments/confirm")
                .with(user("declined"))
                .with(csrf())
                .contentType("application/json")
                .content(body.toString()))
        .andExpect(status().isConflict());
    mvc.perform(get("/api/reservations/" + id).with(user("declined")))
        .andExpect(jsonPath("$.status").value("CANCELLED"));
    reserve("next-buyer", payload(UUID.randomUUID()));
  }

  @Autowired com.sseolmae.payment.PaymentRecovery recovery;

  @Test
  void recoveryRejectsMismatchesThenSettlesWithoutBrowser() throws Exception {
    UUID id = reserve("offline", payload(UUID.randomUUID()));
    String key = "offline-" + id;
    String body = json.createObjectNode().put("orderId", id.toString()).put("paymentKey",key)
        .put("amount",24000).toString();
    mvc.perform(post("/api/payments/confirm").with(user("other")).with(csrf())
        .contentType("application/json").content(body)).andExpect(status().isNotFound());
    when(toss.confirm(id,key,24000)).thenReturn(new TossGateway.Result(key,id.toString(),24000,null,null,null,null));
    mvc.perform(post("/api/payments/confirm").with(user("offline")).with(csrf())
        .contentType("application/json").content(body)).andExpect(status().isBadGateway());
    when(toss.lookup(id)).thenReturn(new TossGateway.Result(key,id.toString(),24000,"DONE",OffsetDateTime.now(),"KRW",12000))
        .thenReturn(new TossGateway.Result(key,id.toString(),24000,"DONE",OffsetDateTime.now(),"KRW",24000));
    recovery.reconcile();
    mvc.perform(get("/api/reservations/"+id).with(user("offline"))).andExpect(jsonPath("$.status").value("PROCESSING"));
    db.update("UPDATE payment SET next_check_at=CURRENT_TIMESTAMP WHERE booking_id=?",id);
    recovery.reconcile();
    mvc.perform(get("/api/reservations/"+id).with(user("offline"))).andExpect(jsonPath("$.status").value("CONFIRMED"));
    verify(toss,times(1)).confirm(id,key,24000);
  }

  @Test void staffControlsAndRefundLifecycle() throws Exception {
    mvc.perform(get("/api/staff/slots").with(user("visitor"))).andExpect(status().isForbidden());
    mvc.perform(get("/api/session").with(user("operator")));
    UUID operator=db.queryForObject("SELECT id FROM venue_user WHERE subject='operator'",UUID.class);
    when(staff.includes(operator)).thenReturn(true);
    var terms=json.createObjectNode().put("capacity",2).put("price",15000).put("childPrice",5000).put("saleOpen",true);
    mvc.perform(put("/api/staff/slots/"+slot).with(user("operator")).with(csrf()).contentType("application/json").content(terms.toString()))
      .andExpect(status().isOk());
    var packTerms = json.createObjectNode().put("name","가족 패키지").put("ticketType","MEDIA_ART")
        .put("adultPrice",15000).put("childPrice",5000).put("active",true);
    mvc.perform(put("/api/staff/packages/"+packageId).with(user("operator")).with(csrf())
        .contentType("application/json").content(packTerms.toString())).andExpect(status().isNoContent());
    String familyOrder = json.writeValueAsString(new ReservationRequest(slot,UUID.randomUUID(),1,1,packageId,20000));
    UUID id=reserve("family",familyOrder);
    mvc.perform(get("/api/reservations/"+id).with(user("family"))).andExpect(jsonPath("$.amount").value(20000));
    terms.put("capacity",1);
    mvc.perform(put("/api/staff/slots/"+slot).with(user("operator")).with(csrf()).contentType("application/json").content(terms.toString()))
      .andExpect(status().isConflict());
    String key="f-"+id;
    db.update("UPDATE booking SET status='CONFIRMED' WHERE id=?",id);
    db.update("INSERT INTO payment(booking_id,payment_key) VALUES(?,?)",id,key);
    when(toss.refund(id,key,20000)).thenReturn(new TossGateway.Result(key,id.toString(),20000,"CANCELED",null,"KRW",0));
    for(int i=0;i<2;i++) mvc.perform(post("/api/payments/"+id+"/refund").with(user("family")).with(csrf()))
      .andExpect(status().isOk()).andExpect(jsonPath("$.status").value("CANCELLED"));
    verify(toss,times(1)).refund(id,key,20000);
    String onsiteOrder = json.writeValueAsString(new ReservationRequest(slot,UUID.randomUUID(),1,1,packageId,20000));
    UUID admitted=reserve("onsite",onsiteOrder);
    db.update("UPDATE booking SET status='CONFIRMED' WHERE id=?",admitted);
    db.update("UPDATE visit_slot SET starts_at=? WHERE id=?",OffsetDateTime.now(),slot);
    mvc.perform(post("/api/staff/reservations/"+admitted+"/admit").with(user("operator")).with(csrf())).andExpect(status().isOk());
    mvc.perform(post("/api/staff/reservations/"+admitted+"/admit").with(user("operator")).with(csrf())).andExpect(status().isConflict());
    mvc.perform(post("/api/payments/"+admitted+"/refund").with(user("onsite")).with(csrf())).andExpect(status().isConflict());
  }
}
