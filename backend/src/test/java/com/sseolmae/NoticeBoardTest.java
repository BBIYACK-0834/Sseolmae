package com.sseolmae;

import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.test.web.servlet.MockMvc;

@SpringBootTest(properties = {"spring.datasource.url=jdbc:h2:mem:notices", "DEVELOPER_PASSWORD=notice-admin-fixture"})
@AutoConfigureMockMvc
class NoticeBoardTest {
  @Autowired MockMvc mvc;
  @Autowired ObjectMapper json;

  @Test void publicCanReadButOnlyStaffCanPublishWithCsrf() throws Exception {
    var draft = """
        {"title":" 운영 안내 ","body":"<b>공지</b>\\n둘째 줄"}
        """;
    mvc.perform(get("/api/notices")).andExpect(status().isOk()).andExpect(jsonPath("$.items").isEmpty());
    mvc.perform(post("/api/staff/notices").with(csrf()).contentType(MediaType.APPLICATION_JSON).content(draft))
        .andExpect(status().isUnauthorized());
    mvc.perform(post("/api/auth/register").with(csrf()).contentType(MediaType.APPLICATION_JSON)
        .content("{\"email\":\"notice@example.com\",\"password\":\"member-notice-pass\"}"))
        .andExpect(status().isCreated());
    var member = login("notice@example.com", "member-notice-pass");
    mvc.perform(post("/api/staff/notices").session(member).with(csrf()).contentType(MediaType.APPLICATION_JSON).content(draft))
        .andExpect(status().isForbidden());

    var admin = login("erty0834", "notice-admin-fixture");
    mvc.perform(post("/api/staff/notices").session(admin).contentType(MediaType.APPLICATION_JSON).content(draft))
        .andExpect(status().isForbidden());
    mvc.perform(post("/api/staff/notices").session(admin).with(csrf()).contentType(MediaType.APPLICATION_JSON)
        .content("{\"title\":\" \" ,\"body\":\"내용\"}"))
        .andExpect(status().isBadRequest());
    var response = mvc.perform(post("/api/staff/notices").session(admin).with(csrf())
        .contentType(MediaType.APPLICATION_JSON).content(draft))
        .andExpect(status().isCreated()).andExpect(jsonPath("$.title").value("운영 안내"))
        .andReturn().getResponse();
    var posted = json.readTree(response.getContentAsByteArray());
    var id = posted.path("id").asText();
    mvc.perform(get("/api/notices")).andExpect(status().isOk())
        .andExpect(jsonPath("$.items[0].id").value(id)).andExpect(jsonPath("$.items[0].body").doesNotExist());
    mvc.perform(get("/api/notices/" + id)).andExpect(status().isOk())
        .andExpect(jsonPath("$.body").value("<b>공지</b>\n둘째 줄"))
        .andExpect(jsonPath("$.createdAt").value(posted.path("createdAt").asText()))
        .andExpect(jsonPath("$.authorId").doesNotExist());
  }

  private MockHttpSession login(String username, String password) throws Exception {
    return (MockHttpSession) mvc.perform(post("/api/auth/login").with(csrf()).param("email", username).param("password", password))
        .andExpect(status().isNoContent()).andReturn().getRequest().getSession(false);
  }
}
