package com.Hospital.Management.System.security;

import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.util.Base64;
import java.util.Optional;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

@Service
public class OtpDeliveryService {
    private final Optional<JavaMailSender> mailSender;
    private final String emailFrom;
    private final String twilioAccountSid;
    private final String twilioAuthToken;
    private final String twilioFromNumber;

    public OtpDeliveryService(
            Optional<JavaMailSender> mailSender,
            @Value("${app.password-reset.email-from:no-reply@hospital.local}") String emailFrom,
            @Value("${app.password-reset.twilio-account-sid:}") String twilioAccountSid,
            @Value("${app.password-reset.twilio-auth-token:}") String twilioAuthToken,
            @Value("${app.password-reset.twilio-from-number:}") String twilioFromNumber) {
        this.mailSender = mailSender;
        this.emailFrom = emailFrom;
        this.twilioAccountSid = twilioAccountSid;
        this.twilioAuthToken = twilioAuthToken;
        this.twilioFromNumber = twilioFromNumber;
    }

    public void sendEmail(String email, String otp) {
        if (email == null || email.isBlank() || mailSender.isEmpty()) {
            return;
        }
        SimpleMailMessage message = new SimpleMailMessage();
        message.setFrom(emailFrom);
        message.setTo(email.trim());
        message.setSubject("Your password reset OTP");
        message.setText("Your password reset OTP is " + otp + ". It expires in 10 minutes.");
        mailSender.get().send(message);
    }

    public void sendSms(String phoneNumber, String otp) {
        if (phoneNumber == null || phoneNumber.isBlank()
                || twilioAccountSid.isBlank()
                || twilioAuthToken.isBlank()
                || twilioFromNumber.isBlank()) {
            return;
        }
        try {
            String body = "Your password reset OTP is " + otp + ". It expires in 10 minutes.";
            String form = "To=" + URLEncoder.encode(phoneNumber.trim(), StandardCharsets.UTF_8)
                    + "&From=" + URLEncoder.encode(twilioFromNumber.trim(), StandardCharsets.UTF_8)
                    + "&Body=" + URLEncoder.encode(body, StandardCharsets.UTF_8);
            String credentials = Base64.getEncoder().encodeToString(
                    (twilioAccountSid + ":" + twilioAuthToken).getBytes(StandardCharsets.UTF_8));
            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create("https://api.twilio.com/2010-04-01/Accounts/"
                            + twilioAccountSid + "/Messages.json"))
                    .header("Authorization", "Basic " + credentials)
                    .header("Content-Type", "application/x-www-form-urlencoded")
                    .POST(HttpRequest.BodyPublishers.ofString(form))
                    .build();
            HttpResponse<String> response = HttpClient.newHttpClient()
                    .send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() >= 300) {
                throw new IllegalStateException("SMS provider returned HTTP " + response.statusCode());
            }
        } catch (Exception exception) {
            throw new IllegalStateException("Could not send OTP by SMS.", exception);
        }
    }
}
