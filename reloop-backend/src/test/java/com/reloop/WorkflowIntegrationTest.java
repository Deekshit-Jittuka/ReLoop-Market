package com.reloop;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.math.BigDecimal;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * End-to-end API test of the primary workflow against an in-memory database.
 * Tests run in order and share state, mirroring the judged demonstration.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@TestMethodOrder(MethodOrderer.OrderAnnotation.class)
class WorkflowIntegrationTest {

    @Autowired
    MockMvc mvc;
    @Autowired
    ObjectMapper mapper;

    static String supplierToken, supplier2Token, buyerToken, sameOrgBuyerToken, verifierToken;
    static long listingId, request1, request2, request3, exchange1, exchange2, exchange3, dispute3;

    // ---------------------------------------------------------------- helpers

    private String auth(String token) {
        return "Bearer " + token;
    }

    private JsonNode body(MvcResult r) throws Exception {
        return mapper.readTree(r.getResponse().getContentAsString());
    }

    private MvcResult send(MockHttpServletRequestBuilder b, int expected) throws Exception {
        MvcResult r = mvc.perform(b).andReturn();
        assertEquals(expected, r.getResponse().getStatus(), "Unexpected status. Body: " + r.getResponse().getContentAsString());
        return r;
    }

    private MockHttpServletRequestBuilder json(MockHttpServletRequestBuilder b, String token, Object payload) throws Exception {
        b.contentType(MediaType.APPLICATION_JSON);
        if (payload != null) {
            b.content(mapper.writeValueAsString(payload));
        }
        if (token != null) {
            b.header("Authorization", auth(token));
        }
        return b;
    }

    private String register(String role, String email) throws Exception {
        Map<String, Object> payload = Map.of("fullName", "Test " + role, "email", email, "password", "Password@123",
                "confirmPassword", "Password@123", "phone", "+91 90000 12345", "organizationName", "Org " + role,
                "organizationType", "Company", "role", "ORGANIZATION");
        MvcResult r = send(json(post("/api/auth/register"), null, payload), 201);
        return body(r).get("token").asText();
    }

    private String register(String role, String email, String organizationName) throws Exception {
        Map<String, Object> payload = Map.of("fullName", "Test " + role, "email", email, "password", "Password@123",
                "confirmPassword", "Password@123", "phone", "+91 90000 12345", "organizationName", organizationName,
                "organizationType", "Company", "role", "ORGANIZATION");
        MvcResult r = send(json(post("/api/auth/register"), null, payload), 201);
        return body(r).get("token").asText();
    }

    private String login(String email, String password) throws Exception {
        MvcResult r = send(json(post("/api/auth/login"), null, Map.of("email", email, "password", password)), 200);
        return body(r).get("token").asText();
    }

    private byte[] png() throws Exception {
        BufferedImage img = new BufferedImage(10, 10, BufferedImage.TYPE_INT_RGB);
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        ImageIO.write(img, "png", out);
        return out.toByteArray();
    }

    private Map<String, Object> listingData(String name, String qty) {
        return Map.of("name", name, "categoryId", 1, "description", "Test description", "quantity", qty,
                "unit", "KG", "conditionGrade", "GOOD", "location", "Hyderabad", "saveAsDraft", false);
    }

    private MockHttpServletRequestBuilder multipartListing(HttpMethod method, String url, String token,
                                                          Map<String, Object> data, boolean withImage) throws Exception {
        var b = method == HttpMethod.POST ? multipart(url) : multipart(method, url);
        b.file(new MockMultipartFile("data", "", "application/json", mapper.writeValueAsBytes(data)));
        if (withImage) {
            b.file(new MockMultipartFile("images", "photo.png", "image/png", png()));
        }
        return b.header("Authorization", auth(token));
    }

    private BigDecimal available() throws Exception {
        MvcResult r = send(get("/api/public/materials/" + listingId), 200);
        return new BigDecimal(body(r).get("availableQuantity").asText());
    }

    private void assertQty(String expected, BigDecimal actual) {
        assertEquals(0, new BigDecimal(expected).compareTo(actual), "Expected " + expected + " but was " + actual);
    }

    // ---------------------------------------------------------------- tests

    @Test
    @Order(1)
    void registersSupplierAndBuyer() throws Exception {
        supplierToken = register("SUPPLIER", "supplier@test.local");
        supplier2Token = register("SUPPLIER", "supplier2@test.local");
        buyerToken = register("BUYER", "buyer@test.local");
        sameOrgBuyerToken = register("BUYER", "same-org-buyer@test.local", "Org SUPPLIER");
    }

    @Test
    @Order(2)
    void rejectsDuplicateEmailAndVerifierRegistration() throws Exception {
        Map<String, Object> dup = Map.of("fullName", "X", "email", "buyer@test.local", "password", "Password@123",
                "confirmPassword", "Password@123", "phone", "+91 90000 12345", "organizationName", "Org",
                "organizationType", "Company", "role", "ORGANIZATION");
        send(json(post("/api/auth/register"), null, dup), 409);
        Map<String, Object> verifier = Map.of("fullName", "X", "email", "evil@test.local", "password", "Password@123",
                "confirmPassword", "Password@123", "phone", "+91 90000 12345", "organizationName", "Org",
                "organizationType", "Company", "role", "VERIFIER");
        send(json(post("/api/auth/register"), null, verifier), 400);
    }

    @Test
    @Order(3)
    void loginSucceedsAndInvalidLoginFails() throws Exception {
        login("supplier@test.local", "Password@123");
        send(json(post("/api/auth/login"), null, Map.of("email", "supplier@test.local", "password", "wrong")), 401);
        verifierToken = login("verifier@test.local", "Verifier@1234");
    }

    @Test
    @Order(4)
    void unauthorizedRoleAccessIsBlocked() throws Exception {
        send(get("/api/requests/mine"), 401);
        send(multipartListing(HttpMethod.POST, "/api/listings", verifierToken, listingData("Nope", "10"), true), 403);
        send(get("/api/verifier/overview").header("Authorization", auth(supplierToken)), 403);
    }

    @Test
    @Order(5)
    void supplierCreatesListing() throws Exception {
        MvcResult r = send(multipartListing(HttpMethod.POST, "/api/listings", supplierToken,
                listingData("Pine wood offcuts", "100"), true), 201);
        listingId = body(r).get("id").asLong();
        assertEquals("ACTIVE", body(r).get("status").asText());
        assertEquals(1, body(r).get("images").size());
        // publishing without a photograph is refused
        send(multipartListing(HttpMethod.POST, "/api/listings", supplierToken, listingData("No photo", "5"), false), 400);
    }

    @Test
    @Order(6)
    void supplierEditsOwnListingButAnotherSupplierCannot() throws Exception {
        Map<String, Object> edited = Map.of("name", "Pine wood offcuts", "categoryId", 1, "description", "Updated",
                "quantity", "100", "unit", "KG", "conditionGrade", "GOOD", "location", "Hyderabad", "saveAsDraft", false);
        send(multipartListing(HttpMethod.PUT, "/api/listings/" + listingId, supplierToken, edited, false), 200);
        send(multipartListing(HttpMethod.PUT, "/api/listings/" + listingId, supplier2Token, edited, false), 403);
        send(delete("/api/listings/" + listingId).header("Authorization", auth(supplier2Token)), 403);
    }

    @Test
    @Order(7)
    void buyerSearchesMaterials() throws Exception {
        MvcResult r = send(get("/api/public/materials").param("q", "pine").param("sort", "relevance")
                .header("Authorization", auth(buyerToken)), 200);
        assertEquals(1, body(r).get("content").size());
        MvcResult sameOrg = send(get("/api/public/materials").param("q", "pine")
                .header("Authorization", auth(sameOrgBuyerToken)), 200);
        assertEquals(0, body(sameOrg).get("content").size(), "An organization must not browse its own listings as buying opportunities");
        MvcResult none = send(get("/api/public/materials").param("q", "does-not-exist"), 200);
        assertEquals(0, body(none).get("content").size());
    }

    @Test
    @Order(8)
    void buyerRequestsAndExcessiveQuantityIsRefused() throws Exception {
        Map<String, Object> sameOrgAttempt = Map.of("materialId", listingId, "requestedQuantity", 10);
        send(json(post("/api/requests"), sameOrgBuyerToken, sameOrgAttempt), 409);
        Map<String, Object> ok = Map.of("materialId", listingId, "requestedQuantity", 40, "message", "Need it");
        MvcResult r = send(json(post("/api/requests"), buyerToken, ok), 201);
        request1 = body(r).get("id").asLong();
        assertEquals(false, body(r).path("supplier").has("phone"), "Private phone numbers must not be returned in buyer-facing request payloads");
        Map<String, Object> tooMuch = Map.of("materialId", listingId, "requestedQuantity", 500);
        send(json(post("/api/requests"), buyerToken, tooMuch), 400);
        Map<String, Object> zero = Map.of("materialId", listingId, "requestedQuantity", 0);
        send(json(post("/api/requests"), buyerToken, zero), 400);
    }

    @Test
    @Order(9)
    void supplierAcceptsAndQuantityIsReserved() throws Exception {
        send(json(patch("/api/requests/" + request1 + "/accept"), buyerToken, null), 403);
        send(json(patch("/api/requests/" + request1 + "/accept"), supplier2Token, null), 403);
        MvcResult r = send(json(patch("/api/requests/" + request1 + "/accept"), supplierToken, null), 200);
        assertEquals("ACCEPTED", body(r).get("status").asText());
        exchange1 = body(r).get("exchangeId").asLong();
        assertQty("60", available());
        // the same request cannot be accepted twice
        send(json(patch("/api/requests/" + request1 + "/accept"), supplierToken, null), 409);
        assertQty("60", available());
    }

    @Test
    @Order(10)
    void bothPartiesConfirmAndVerifierVerifies() throws Exception {
        Map<String, Object> schedule = Map.of("collectionLocation", "Gate 2", "collectionSchedule", "2030-01-15T10:00");
        send(json(patch("/api/exchanges/" + exchange1 + "/schedule"), supplierToken, schedule), 200);
        Map<String, Object> forty = Map.of("actualQuantity", 40);
        MvcResult first = send(json(post("/api/exchanges/" + exchange1 + "/confirm"), supplierToken, forty), 200);
        assertEquals("AWAITING_CONFIRMATION", body(first).get("status").asText());
        // a verifier cannot verify before completion, and one party cannot confirm twice
        send(json(patch("/api/verifier/exchanges/" + exchange1 + "/verify"), verifierToken, Map.of("approve", true)), 409);
        send(json(post("/api/exchanges/" + exchange1 + "/confirm"), supplierToken, forty), 409);
        MvcResult second = send(json(post("/api/exchanges/" + exchange1 + "/confirm"), buyerToken, forty), 200);
        assertEquals("COMPLETED", body(second).get("status").asText());
        // buyers and suppliers cannot do verifier-only actions
        send(json(patch("/api/verifier/exchanges/" + exchange1 + "/verify"), buyerToken, Map.of("approve", true)), 403);
        MvcResult verified = send(json(patch("/api/verifier/exchanges/" + exchange1 + "/verify"), verifierToken,
                Map.of("approve", true, "notes", "Checked")), 200);
        assertEquals("VERIFIED", body(verified).get("status").asText());
        assertEquals("Network Verifier", body(verified).get("verifiedBy").asText());
        assertQty("60", available());
    }

    @Test
    @Order(11)
    void counterOfferFlowReservesCounteredQuantity() throws Exception {
        Map<String, Object> req = Map.of("materialId", listingId, "requestedQuantity", 30);
        request2 = body(send(json(post("/api/requests"), buyerToken, req), 201)).get("id").asLong();
        Map<String, Object> counter = Map.of("counterQuantity", 20, "counterMessage", "Only 20 right now");
        MvcResult c = send(json(patch("/api/requests/" + request2 + "/counter"), supplierToken, counter), 200);
        assertEquals("COUNTERED", body(c).get("status").asText());
        assertQty("60", available());
        send(json(patch("/api/requests/" + request2 + "/counter"), supplierToken,
                Map.of("counterQuantity", 999)), 409);
        MvcResult accepted = send(json(patch("/api/requests/" + request2 + "/counter/accept"), buyerToken, null), 200);
        assertEquals("ACCEPTED", body(accepted).get("status").asText());
        exchange2 = body(accepted).get("exchangeId").asLong();
        assertQty("40", available());
    }

    @Test
    @Order(12)
    void cancellingAcceptedRequestReleasesQuantity() throws Exception {
        send(json(patch("/api/requests/" + request2 + "/cancel"), buyerToken, null), 200);
        assertQty("60", available());
    }

    @Test
    @Order(13)
    void mismatchedConfirmationsOpenDisputeAndVerifierResolvesIt() throws Exception {
        Map<String, Object> req = Map.of("materialId", listingId, "requestedQuantity", 10);
        request3 = body(send(json(post("/api/requests"), buyerToken, req), 201)).get("id").asLong();
        MvcResult acc = send(json(patch("/api/requests/" + request3 + "/accept"), supplierToken, null), 200);
        exchange3 = body(acc).get("exchangeId").asLong();
        assertQty("50", available());

        Map<String, Object> schedule = Map.of("collectionLocation", "Gate 3", "collectionSchedule", "2030-02-01T09:30");
        send(json(patch("/api/exchanges/" + exchange3 + "/schedule"), supplierToken, schedule), 200);
        send(json(post("/api/exchanges/" + exchange3 + "/confirm"), supplierToken, Map.of("actualQuantity", 10)), 200);
        MvcResult mismatch = send(json(post("/api/exchanges/" + exchange3 + "/confirm"), buyerToken,
                Map.of("actualQuantity", 8)), 200);
        assertEquals("DISPUTED", body(mismatch).get("status").asText());

        MvcResult list = send(get("/api/verifier/disputes").header("Authorization", auth(verifierToken)), 200);
        dispute3 = body(list).get(0).get("id").asLong();
        Map<String, Object> resolve = Map.of("finalQuantity", 8, "resolutionNotes", "Buyer count confirmed on site");
        send(json(patch("/api/verifier/disputes/" + dispute3 + "/resolve"), supplierToken, resolve), 403);
        MvcResult resolved = send(json(patch("/api/verifier/disputes/" + dispute3 + "/resolve"), verifierToken, resolve), 200);
        assertEquals("RESOLVED", body(resolved).get("status").asText());
        // 10 reserved, 8 handed over: the 2 unit shortfall returns to the listing
        assertQty("52", available());
        MvcResult ex = send(get("/api/exchanges/" + exchange3).header("Authorization", auth(buyerToken)), 200);
        assertEquals("COMPLETED", body(ex).get("status").asText());
    }

    @Test
    @Order(14)
    void dashboardAndReportNumbersMatchTheData() throws Exception {
        MvcResult s = send(get("/api/dashboard/summary").header("Authorization", auth(supplierToken)), 200);
        assertEquals(1, body(s).get("totalListings").asInt());
        assertEquals(2, body(s).get("completedExchanges").asInt());
        assertEquals(0, body(s).get("pendingRequests").asInt());

        MvcResult b = send(get("/api/dashboard/summary").header("Authorization", auth(buyerToken)), 200);
        assertEquals(3, body(b).get("totalRequests").asInt());

        MvcResult rep = send(get("/api/reports/circularity").header("Authorization", auth(supplierToken)), 200);
        assertQty("100", new BigDecimal(body(rep).get("totalListed").asText()));
        assertQty("48", new BigDecimal(body(rep).get("totalExchanged").asText()));
        assertQty("40", new BigDecimal(body(rep).get("totalVerified").asText()));

        MvcResult v = send(get("/api/verifier/overview").header("Authorization", auth(verifierToken)), 200);
        assertEquals(1, body(v).get("verifiedExchanges").asInt());
        assertEquals(1, body(v).get("awaitingVerification").asInt());
    }

    @Test
    @Order(15)
    void notificationsAreStoredInTheDatabase() throws Exception {
        MvcResult r = send(get("/api/notifications").header("Authorization", auth(supplierToken)), 200);
        Assertions.assertTrue(body(r).size() > 0);
    }
}
