package com.sseolmae;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.*;

import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import javax.imageio.ImageIO;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.mock.web.*;
import org.springframework.test.web.servlet.MockMvc;

@SpringBootTest(properties={"spring.datasource.url=jdbc:h2:mem:developer","DEVELOPER_PASSWORD=fixture-only-value"})
@AutoConfigureMockMvc
class DeveloperAccessTest {
  @Autowired MockMvc mvc;
  @Autowired ObjectMapper json;
  MockHttpSession login(String name,String password) throws Exception {
    return (MockHttpSession)mvc.perform(post("/api/auth/login").with(csrf()).param("email",name).param("password",password))
        .andExpect(status().isNoContent()).andReturn().getRequest().getSession(false);
  }
  @Test void onlyPrivateAccountCanManageImages() throws Exception {
    String pass="ordinary-test-pass";
    mvc.perform(post("/api/auth/register").with(csrf()).contentType("application/json")
        .content("{\"email\":\"erty0834@example.com\",\"password\":\""+pass+"\",\"staff\":true}")).andExpect(status().isCreated());
    var member=login("erty0834@example.com",pass);
    mvc.perform(get("/api/session").session(member)).andExpect(jsonPath("$.staff").value(false));
    mvc.perform(get("/api/staff/slots").with(oauth2Login().attributes(a->a.put("sub","erty0834")))).andExpect(status().isForbidden());
    var admin=login("erty0834","fixture-only-value");
    mvc.perform(get("/api/session").session(admin)).andExpect(jsonPath("$.staff").value(true));
    var out=new ByteArrayOutputStream();
    ImageIO.write(new BufferedImage(3,3,BufferedImage.TYPE_INT_RGB),"jpeg",out);
    var file=new MockMultipartFile("file","test.jpg","image/jpeg",out.toByteArray());
    mvc.perform(multipart("/api/staff/home-images").file(file).session(member).with(csrf())).andExpect(status().isForbidden());
    for(int i=0;i<2;i++)mvc.perform(multipart("/api/staff/home-images").file(file).session(admin).with(csrf())).andExpect(status().isCreated());
    var response=mvc.perform(get("/api/home-images")).andExpect(status().isOk()).andReturn().getResponse();
    var ids=json.readTree(response.getContentAsString()); assertEquals(2,ids.size());
    var id=ids.get(0).asLong();
    mvc.perform(get("/api/home-images/"+id)).andExpect(status().isOk()).andExpect(content().contentType("image/jpeg"));
    mvc.perform(delete("/api/staff/home-images/"+id).session(member).with(csrf())).andExpect(status().isForbidden());
    mvc.perform(delete("/api/staff/home-images/"+id).session(admin).with(csrf())).andExpect(status().isNoContent());
  }
}
