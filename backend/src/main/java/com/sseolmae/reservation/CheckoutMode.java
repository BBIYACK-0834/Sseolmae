package com.sseolmae.reservation;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.env.Environment;
import org.springframework.core.env.Profiles;
import org.springframework.stereotype.Component;

@Component
public class CheckoutMode {
  private final boolean demo;

  public CheckoutMode(Environment environment,
      @Value("${venue.toss-client}") String clientKey, @Value("${venue.toss-secret}") String secretKey) {
    demo = environment.acceptsProfiles(Profiles.of("demo & !prod")) && clientKey.isBlank() && secretKey.isBlank();
  }

  public boolean demo() {
    return demo;
  }
}
