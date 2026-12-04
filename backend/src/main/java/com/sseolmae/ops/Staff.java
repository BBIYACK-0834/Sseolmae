package com.sseolmae.ops;

import java.util.UUID;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Component;

@Component
public class Staff {
  public static final String LOGIN = "erty0834";
  private final JdbcTemplate db;
  private final String hash;
  public Staff(JdbcTemplate db, PasswordEncoder encoder, @Value("${DEVELOPER_PASSWORD:}") String password) {
    this.db=db;
    hash=password.isBlank()?null:encoder.encode(password);
  }
  public boolean includes(UUID id) {
    return hash!=null && id!=null && Boolean.TRUE.equals(db.queryForObject(
        "SELECT COUNT(*)=1 FROM venue_user WHERE id=? AND provider='developer' AND subject=?",Boolean.class,id,LOGIN));
  }
  public UserDetails principal() {
    if(hash==null) throw new UsernameNotFoundException("계정 정보를 확인해 주세요.");
    UUID id = UUID.nameUUIDFromBytes(("sseolmae:developer:" + LOGIN).getBytes(java.nio.charset.StandardCharsets.UTF_8));
    db.update("MERGE INTO venue_user(id,provider,subject) KEY(provider,subject) VALUES(?, 'developer', ?)", id, LOGIN);
    return User.withUsername(id.toString()).password(hash).roles("USER").build();
  }
}
