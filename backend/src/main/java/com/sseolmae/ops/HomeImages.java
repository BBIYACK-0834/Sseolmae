package com.sseolmae.ops;

import com.sseolmae.auth.Accounts;
import java.util.List;
import java.io.*;
import javax.imageio.ImageIO;
import org.springframework.http.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

@RestController
public class HomeImages {
  private final Accounts accounts;
  private final Staff staff;
  private final JdbcTemplate db;
  public HomeImages(Accounts accounts, Staff staff, JdbcTemplate db){this.accounts=accounts;this.staff=staff;this.db=db;}
  private void requireStaff(Authentication auth){
    if(!staff.includes(accounts.id(auth))) throw new ResponseStatusException(HttpStatus.FORBIDDEN);
  }
  @GetMapping("/api/home-images")
  List<Long> list(){return db.queryForList("SELECT id FROM home_image ORDER BY id",Long.class);}
  @GetMapping(value="/api/home-images/{id}",produces="image/jpeg")
  byte[] image(@PathVariable long id){
    return db.query("SELECT content FROM home_image WHERE id=?",(r,i)->r.getBytes(1),id).stream()
        .findFirst().orElseThrow(()->new ResponseStatusException(HttpStatus.NOT_FOUND));
  }
  @PostMapping("/api/staff/home-images")
  @ResponseStatus(HttpStatus.CREATED)
  void upload(Authentication auth,@RequestParam MultipartFile file) throws IOException {
    requireStaff(auth);
    try(var data=ImageIO.createImageInputStream(file.getInputStream())){
      var readers=ImageIO.getImageReaders(data);
      if(!readers.hasNext()) throw invalid();
      var reader=readers.next();
      try {
        if(!reader.getFormatName().equalsIgnoreCase("JPEG"))throw invalid();
        reader.setInput(data);
        if((long)reader.getWidth(0)*reader.getHeight(0)>16000000)throw invalid();
        var bytes=new ByteArrayOutputStream();
        if(!ImageIO.write(reader.read(0),"jpeg",bytes))throw invalid();
        db.update("INSERT INTO home_image(content) VALUES(?)",bytes.toByteArray());
      } catch(javax.imageio.IIOException malformed){throw invalid();}
      finally{reader.dispose();}
    }
  }
  private ResponseStatusException invalid(){return new ResponseStatusException(HttpStatus.BAD_REQUEST,"1600만 화소 이하 JPEG 사진을 선택하세요.");}
  @DeleteMapping("/api/staff/home-images/{id}")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  void remove(Authentication auth,@PathVariable long id){requireStaff(auth);db.update("DELETE FROM home_image WHERE id=?",id);}
}
