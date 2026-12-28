package com.Hospital.Management.System.security;

import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.util.Base64;
import java.util.Optional;
import org.springframework.http.HttpStatus;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@Service
public class OtpDeliveryService {
    private final Optional<JavaMailSender> mailSender;
    private final String mailHost;
    private final String emailFrom;
    private final String twilioAccountSid;
    private final String twilioAuthToken;
    private final String twilioFromNumber;

    public OtpDeliveryService(
            Optional<JavaMailSender> mailSender,
            @Value("${spring.mail.host:}") String mailHost,
            @Value("${app.password-reset.email-from:no-reply@hospital.local}") String emailFrom,
            @Value("${app.password-reset.twilio-account-sid:}") String twilioAccountSid,
            @Value("${app.password-reset.twilio-auth-token:}") String twilioAuthToken,
            @Value("${app.password-reset.twilio-from-number:}") String twilioFromNumber) {
        this.mailSender = mailSender;
        this.mailHost = mailHost;
        this.emailFrom = emailFrom;
        this.twilioAccountSid = twilioAccountSid;
        this.twilioAuthToken = twilioAuthToken;
        this.twilioFromNumber = twilioFromNumber;
    }

    public void requireDeliveryConfigured(UserRole role) {
        boolean emailConfigured = !mailHost.isBlank() && mailSender.isPresent();
        boolean smsConfigured = !twilioAccountSid.isBlank()
                && !twilioAuthToken.isBlank()
                && !twilioFromNumber.isBlank();
        if (!emailConfigured || ((role == UserRole.PATIENT || role == UserRole.DOCTOR) && !smsConfigured)) {
            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "Password reset delivery is not configured. Please contact support.");
        }
    }

    public void sendEmail(String email, String otp) {
        if (email == null || email.isBlank()) {
            throw new IllegalStateException("The account has no email address configured.");
        }
        SimpleMailMessage message = new SimpleMailMessage();
        message.setFrom(emailFrom);
        message.setTo(email.trim());
        message.setSubject("Your password reset OTP");
        message.setText("Your password reset OTP is " + otp + ". It expires in 10 minutes.");
        mailSender.get().send(message);
    }

    public void sendSms(String phoneNumber, String otp) {
        if (phoneNumber == null || phoneNumber.isBlank()) {
            throw new IllegalStateException("The account has no phone number configured.");
        }
        if (twilioAccountSid.isBlank() || twilioAuthToken.isBlank() || twilioFromNumber.isBlank()) {
            throw new IllegalStateException("SMS delivery is not configured.");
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
