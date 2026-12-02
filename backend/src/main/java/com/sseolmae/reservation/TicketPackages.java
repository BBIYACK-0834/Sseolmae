package com.sseolmae.reservation;

import com.sseolmae.auth.Accounts;
import com.sseolmae.ops.Staff;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
public class TicketPackages {
  private final JdbcTemplate db;
  private final Accounts accounts;
  private final Staff staff;

  public TicketPackages(JdbcTemplate db, Accounts accounts, Staff staff) {
    this.db = db;
    this.accounts = accounts;
    this.staff = staff;
  }

  public record Offer(UUID id, String name, TicketType ticketType, int adultPrice, int childPrice, boolean active) {}

  record Terms(@NotBlank @Size(max = 80) String name, @NotNull TicketType ticketType,
      @NotNull @Min(1) @Max(10000000) Integer adultPrice,
      @NotNull @Min(1) @Max(10000000) Integer childPrice, @NotNull Boolean active) {}

  private Offer read(ResultSet row, int index) throws SQLException {
    return new Offer(row.getObject("id", UUID.class), row.getString("name"),
        TicketType.valueOf(row.getString("ticket_type")), row.getInt("adult_price"),
        row.getInt("child_price"), row.getBoolean("active"));
  }

  @GetMapping("/api/packages")
  List<Offer> available() {
    return db.query("SELECT * FROM ticket_package WHERE active ORDER BY ticket_type,name,id", this::read);
  }

  @GetMapping("/api/staff/packages")
  List<Offer> all(Authentication auth) {
    requireStaff(auth);
    return db.query("SELECT * FROM ticket_package ORDER BY ticket_type,name,id", this::read);
  }

  @PostMapping("/api/staff/packages")
  @ResponseStatus(HttpStatus.CREATED)
  void create(Authentication auth, @Valid @RequestBody Terms input) {
    requireStaff(auth);
    db.update("INSERT INTO ticket_package (id,name,ticket_type,adult_price,child_price,active) VALUES (?,?,?,?,?,?)",
        UUID.randomUUID(), input.name().strip(), input.ticketType().name(), input.adultPrice(), input.childPrice(), input.active());
  }

  @PutMapping("/api/staff/packages/{id}")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  void update(Authentication auth, @PathVariable UUID id, @Valid @RequestBody Terms input) {
    requireStaff(auth);
    if (db.update("UPDATE ticket_package SET name=?,ticket_type=?,adult_price=?,child_price=?,active=? WHERE id=?",
        input.name().strip(), input.ticketType().name(), input.adultPrice(), input.childPrice(), input.active(), id) == 0) {
      throw new ResponseStatusException(HttpStatus.NOT_FOUND, "패키지를 찾을 수 없습니다.");
    }
  }

  Offer lockOffer(UUID id) {
    return db.query("SELECT * FROM ticket_package WHERE id=? FOR UPDATE", this::read, id).stream()
        .filter(Offer::active).findFirst()
        .orElseThrow(() -> new ResponseStatusException(HttpStatus.CONFLICT, "현재 선택할 수 없는 패키지입니다."));
  }

  private void requireStaff(Authentication auth) {
    if (!staff.includes(accounts.id(auth))) {
      throw new ResponseStatusException(HttpStatus.FORBIDDEN, "운영자 권한이 필요합니다.");
    }
  }
}
