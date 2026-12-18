package com.reloop.config;

import com.reloop.dto.RequestDto.CreateRequest;
import com.reloop.dto.RequestDto.RequestResponse;
import com.reloop.entity.Enums.ConditionGrade;
import com.reloop.entity.Enums.ListingStatus;
import com.reloop.entity.Enums.Role;
import com.reloop.entity.Enums.UnitType;
import com.reloop.entity.MaterialCategory;
import com.reloop.entity.MaterialImage;
import com.reloop.entity.MaterialListing;
import com.reloop.entity.User;
import com.reloop.repository.MaterialCategoryRepository;
import com.reloop.repository.MaterialListingRepository;
import com.reloop.repository.UserRepository;
import com.reloop.service.AuthService;
import com.reloop.service.ExchangeService;
import com.reloop.service.FileStorageService;
import com.reloop.service.RequestService;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

import javax.imageio.ImageIO;
import java.awt.Color;
import java.awt.Font;
import java.awt.GradientPaint;
import java.awt.Graphics2D;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.Map;

/**
 * Runs at startup. Always creates the material categories and the Network Verifier account
 * (credentials come from configuration, never from public registration). When
 * reloop.seed.demo-data is true and the database has no suppliers, it also creates demo users,
 * listings with generated photographs, and a few requests and exchanges using the real services.
 */
@Component
@RequiredArgsConstructor
public class DataSeeder implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(DataSeeder.class);

    private static final Map<String, String> CATEGORIES = new java.util.LinkedHashMap<>();

    static {
        CATEGORIES.put("Wood Offcuts", "Timber, plywood and board offcuts");
        CATEGORIES.put("Packaging Materials", "Cardboard, pallets, wrap and protective packaging");
        CATEGORIES.put("Reusable Metals", "Steel, aluminium and other reusable metal stock");
        CATEGORIES.put("Furniture and Fixtures", "Desks, shelving, doors and fittings");
        CATEGORIES.put("Unused Equipment", "Tools, machines and electrical equipment");
        CATEGORIES.put("Construction Materials", "Permitted leftover construction materials");
        CATEGORIES.put("Other Industrial Materials", "Other suitable reusable industrial materials");
    }

    private final MaterialCategoryRepository categoryRepository;
    private final MaterialListingRepository listingRepository;
    private final UserRepository userRepository;
    private final AuthService authService;
    private final RequestService requestService;
    private final ExchangeService exchangeService;
    private final FileStorageService storage;

    @Value("${reloop.seed.demo-data:false}")
    private boolean seedDemo;
    @Value("${reloop.seed.demo-password:Demo@1234}")
    private String demoPassword;
    @Value("${reloop.verifier.name:Network Verifier}")
    private String verifierName;
    @Value("${reloop.verifier.email}")
    private String verifierEmail;
    @Value("${reloop.verifier.password}")
    private String verifierPassword;

    @Override
    public void run(String... args) {
        System.setProperty("java.awt.headless", "true");
        CATEGORIES.forEach((name, description) -> {
            if (categoryRepository.findByName(name).isEmpty()) {
                categoryRepository.save(new MaterialCategory(name, description));
            }
        });
        if (!userRepository.existsByEmail(verifierEmail.toLowerCase())) {
            authService.createUser(verifierName, verifierEmail.toLowerCase(), verifierPassword, "+91 90000 00000",
                    Role.VERIFIER, "ReLoop Network", "Verification authority");
            log.info("Network Verifier account created: {}", verifierEmail);
        }
        if (seedDemo && userRepository.countByRole(Role.SUPPLIER) == 0) {
            seedDemoData();
        }
    }

    private void seedDemoData() {
        User s1 = authService.createUser("Anita Rao", "supplier1@reloop.demo", demoPassword, "+91 98480 11111",
                Role.SUPPLIER, "GreenWorks Timber", "Manufacturer");
        User s2 = authService.createUser("Ravi Menon", "supplier2@reloop.demo", demoPassword, "+91 98480 22222",
                Role.SUPPLIER, "Menon Packaging", "Logistics company");
        User b1 = authService.createUser("Kiran Shah", "buyer1@reloop.demo", demoPassword, "+91 98480 33333",
                Role.BUYER, "ReUse Design Studio", "Design studio");
        User b2 = authService.createUser("Meera Iyer", "buyer2@reloop.demo", demoPassword, "+91 98480 44444",
                Role.BUYER, "Community Makerspace", "Non-profit");

        MaterialListing pine = listing(s1, "Wood Offcuts", "Pine wood offcuts",
                "Clean kiln-dried pine offcuts from furniture production. Suitable for craft, shelving and prototyping.",
                "Solid pine, untreated", "200 to 600 mm lengths, 18 to 40 mm thickness", "100", UnitType.KG,
                ConditionGrade.GOOD, "Hyderabad, Telangana", "Weekdays 9:00 to 17:00", new Color(22, 101, 52));
        listing(s1, "Wood Offcuts", "Teak plank offcuts",
                "Premium teak offcuts, sanded on one side. Ideal for small furniture and decorative work.",
                "Solid teak", "300 to 900 mm lengths, 25 mm thickness", "250", UnitType.KG,
                ConditionGrade.LIKE_NEW, "Hyderabad, Telangana", "Weekdays 10:00 to 16:00", new Color(21, 128, 61));
        listing(s1, "Reusable Metals", "Mild steel angle bars",
                "Surplus angle bars from a finished fabrication project, no structural damage.",
                "Mild steel IS 2062", "50 x 50 x 5 mm, 3 m length", "60", UnitType.PIECE,
                ConditionGrade.GOOD, "Pune, Maharashtra", "By appointment", new Color(37, 99, 235));
        MaterialListing pallets = listing(s2, "Packaging Materials", "Wooden shipping pallets",
                "Heat-treated pallets in good condition, reused only once.",
                "Hardwood, ISPM-15 treated", "1200 x 1000 mm", "80", UnitType.PIECE,
                ConditionGrade.GOOD, "Chennai, Tamil Nadu", "Mon to Sat 8:00 to 18:00", new Color(30, 64, 175));
        MaterialListing cardboard = listing(s2, "Packaging Materials", "Corrugated cardboard sheets",
                "Flat, clean double-wall cardboard sheets. Great for storage, crafts and protection.",
                "Double-wall corrugated board", "1000 x 800 mm", "500", UnitType.PIECE,
                ConditionGrade.FAIR, "Chennai, Tamil Nadu", "Mon to Sat 8:00 to 18:00", new Color(14, 116, 144));
        MaterialListing desks = listing(s2, "Furniture and Fixtures", "Office desks",
                "Used office desks from a relocated team. Minor surface wear.",
                "Particle board with steel legs", "1400 x 700 x 750 mm", "12", UnitType.PIECE,
                ConditionGrade.FAIR, "Bengaluru, Karnataka", "Weekends by appointment", new Color(22, 78, 99));

        // A completed exchange that is waiting for verifier review.
        RequestResponse r1 = requestService.create(b1.getId(), new CreateRequest(pine.getId(), new BigDecimal("40"),
                new BigDecimal("1200"), "We build prototype furniture and can collect with our van.", "Weekday mornings"));
        r1 = requestService.accept(s1.getId(), r1.id());
        exchangeService.schedule(s1.getId(), r1.exchangeId(), "GreenWorks yard, Gate 2, Hyderabad",
                LocalDateTime.now().minusDays(1).withHour(10).withMinute(0).withSecond(0).withNano(0));
        exchangeService.confirm(s1.getId(), r1.exchangeId(), new BigDecimal("40"));
        exchangeService.confirm(b1.getId(), r1.exchangeId(), new BigDecimal("40"));

        // An accepted request waiting for collection.
        RequestResponse r2 = requestService.create(b2.getId(), new CreateRequest(pallets.getId(), new BigDecimal("10"),
                null, "Needed for a community workshop.", "Saturday collection"));
        requestService.accept(s2.getId(), r2.id());

        // Pending requests for the supplier to answer.
        requestService.create(b1.getId(), new CreateRequest(cardboard.getId(), new BigDecimal("120"), null,
                "Packaging for our product shipments.", "Any weekday"));
        requestService.create(b2.getId(), new CreateRequest(desks.getId(), new BigDecimal("4"), null,
                "For our new makerspace.", "Weekend pickup"));

        log.info("Demo data created. Demo users: supplier1/2, buyer1/2 @reloop.demo");
    }

    private MaterialListing listing(User supplier, String categoryName, String name, String description,
                                    String composition, String dimensions, String quantity, UnitType unit,
                                    ConditionGrade condition, String location, String pickup, Color color) {
        MaterialListing l = new MaterialListing();
        l.setSupplier(supplier);
        l.setCategory(categoryRepository.findByName(categoryName).orElseThrow());
        l.setName(name);
        l.setDescription(description);
        l.setComposition(composition);
        l.setDimensions(dimensions);
        l.setTotalQuantity(new BigDecimal(quantity));
        l.setAvailableQuantity(new BigDecimal(quantity));
        l.setUnit(unit);
        l.setConditionGrade(condition);
        l.setLocation(location);
        l.setPickupAvailability(pickup);
        l.setStatus(ListingStatus.ACTIVE);
        l.addImage(new MaterialImage(storage.storeBytes(placeholderPng(name, color), "png")));
        return listingRepository.save(l);
    }

    /** Generates a simple coloured photo placeholder so the demo has pictures without any external files. */
    private byte[] placeholderPng(String text, Color color) {
        BufferedImage image = new BufferedImage(800, 600, BufferedImage.TYPE_INT_RGB);
        Graphics2D g = image.createGraphics();
        try {
            g.setPaint(new GradientPaint(0, 0, color, 800, 600, color.brighter()));
            g.fillRect(0, 0, 800, 600);
            g.setColor(new Color(255, 255, 255, 60));
            g.fillOval(480, -120, 520, 520);
            g.setColor(Color.WHITE);
            g.setFont(new Font(Font.SANS_SERIF, Font.BOLD, 44));
            g.drawString(text, 48, 540);
        } catch (RuntimeException ignored) {
            // If no fonts are installed the colour block alone is fine.
        } finally {
            g.dispose();
        }
        try (ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            ImageIO.write(image, "png", out);
            return out.toByteArray();
        } catch (java.io.IOException e) {
            throw new IllegalStateException(e);
        }
    }
}
