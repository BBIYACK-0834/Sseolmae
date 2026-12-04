package com.sseolmae.ops;

import com.sseolmae.auth.Accounts;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
public class Notices {
  private static final int PAGE_SIZE = 20;
  private final JdbcTemplate db;
  private final Accounts accounts;
  private final Staff staff;

  public Notices(JdbcTemplate db, Accounts accounts, Staff staff) {
    this.db = db;
    this.accounts = accounts;
    this.staff = staff;
  }

  public record Summary(UUID id, String title, OffsetDateTime createdAt) {}
  public record Page(List<Summary> items, boolean hasNext) {}
  public record Detail(UUID id, String title, String body, OffsetDateTime createdAt) {}
  public record Draft(
      @NotBlank(message = "제목을 입력해 주세요.")
      @Size(max = 120, message = "제목은 120자 이하로 입력해 주세요.") String title,
      @NotBlank(message = "내용을 입력해 주세요.")
      @Size(max = 5000, message = "내용은 5,000자 이하로 입력해 주세요.") String body) {}

  @GetMapping("/api/notices")
  Page list(@RequestParam(defaultValue = "0") int page) {
    if (page < 0) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "페이지 번호를 확인해 주세요.");
    var items = db.query("""
        SELECT id, title, created_at FROM notice ORDER BY created_at DESC, id DESC LIMIT ? OFFSET ?
        """, (row, index) -> new Summary(row.getObject("id", UUID.class), row.getString("title"),
        row.getObject("created_at", OffsetDateTime.class)), PAGE_SIZE + 1, (long) page * PAGE_SIZE);
    return new Page(items.subList(0, Math.min(items.size(), PAGE_SIZE)), items.size() > PAGE_SIZE);
  }

  @GetMapping("/api/notices/{id}")
  Detail detail(@PathVariable UUID id) {
    return db.query("SELECT id, title, body, created_at FROM notice WHERE id = ?",
        (row, index) -> new Detail(row.getObject("id", UUID.class), row.getString("title"), row.getString("body"),
            row.getObject("created_at", OffsetDateTime.class)), id).stream().findFirst()
        .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "공지를 찾을 수 없습니다."));
  }

  @PostMapping("/api/staff/notices")
  @ResponseStatus(HttpStatus.CREATED)
  Detail publish(Authentication auth, @Valid @RequestBody Draft draft) {
    var author = accounts.id(auth);
    if (!staff.includes(author)) throw new ResponseStatusException(HttpStatus.FORBIDDEN, "관리자만 글을 게시할 수 있습니다.");

    var createdAt = OffsetDateTime.now(ZoneOffset.UTC).truncatedTo(ChronoUnit.MICROS);
    var notice = new Detail(UUID.randomUUID(), draft.title().strip(), draft.body().strip(), createdAt);
    db.update("INSERT INTO notice(id, title, body, created_at, author_id) VALUES (?, ?, ?, ?, ?)",
        notice.id(), notice.title(), notice.body(), notice.createdAt(), author);
    return notice;
  }
}
