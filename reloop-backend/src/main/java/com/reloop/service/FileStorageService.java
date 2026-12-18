package com.reloop.service;

import com.reloop.exception.BadRequestException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.util.Set;
import java.util.UUID;

/** Stores photographs safely: type check by content, size limit and generated file names. */
@Service
public class FileStorageService {

    private static final long MAX_BYTES = 5L * 1024 * 1024;
    private static final Set<String> ALLOWED_TYPES = Set.of("image/jpeg", "image/png", "image/webp");

    private final Path root;

    public FileStorageService(@Value("${reloop.upload.dir}") String uploadDir) throws IOException {
        this.root = Path.of(uploadDir).toAbsolutePath().normalize();
        Files.createDirectories(root);
    }

    public Path getRoot() {
        return root;
    }

    /** Validates and saves an uploaded image. Returns its public path, for example /uploads/abc.png */
    public String store(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new BadRequestException("One of the image files is empty");
        }
        if (file.getSize() > MAX_BYTES) {
            throw new BadRequestException("Each image must be 5 MB or smaller");
        }
        if (file.getContentType() == null || !ALLOWED_TYPES.contains(file.getContentType().toLowerCase())) {
            throw new BadRequestException("Only JPG, PNG or WebP images are allowed");
        }
        try (InputStream in = file.getInputStream()) {
            byte[] head = in.readNBytes(12);
            String ext = detectExtension(head);
            if (ext == null) {
                throw new BadRequestException("The file is not a valid JPG, PNG or WebP image");
            }
            String name = UUID.randomUUID() + "." + ext;
            try (InputStream copyFrom = file.getInputStream()) {
                Files.copy(copyFrom, root.resolve(name), StandardCopyOption.REPLACE_EXISTING);
            }
            return "/uploads/" + name;
        } catch (IOException e) {
            throw new BadRequestException("The image could not be saved");
        }
    }

    /** Used by the demo-data seeder to save generated images. */
    public String storeBytes(byte[] data, String extension) {
        try {
            String name = UUID.randomUUID() + "." + extension;
            Files.write(root.resolve(name), data);
            return "/uploads/" + name;
        } catch (IOException e) {
            throw new IllegalStateException("Could not save image", e);
        }
    }

    public void delete(String publicPath) {
        if (publicPath == null) {
            return;
        }
        String fileName = publicPath.substring(publicPath.lastIndexOf('/') + 1);
        Path target = root.resolve(fileName).normalize();
        if (target.startsWith(root)) {
            try {
                Files.deleteIfExists(target);
            } catch (IOException ignored) {
                // A missing or locked file must not break the request.
            }
        }
    }

    private String detectExtension(byte[] h) {
        if (h.length >= 3 && (h[0] & 0xFF) == 0xFF && (h[1] & 0xFF) == 0xD8 && (h[2] & 0xFF) == 0xFF) {
            return "jpg";
        }
        if (h.length >= 4 && (h[0] & 0xFF) == 0x89 && h[1] == 'P' && h[2] == 'N' && h[3] == 'G') {
            return "png";
        }
        if (h.length >= 12 && h[0] == 'R' && h[1] == 'I' && h[2] == 'F' && h[3] == 'F'
                && h[8] == 'W' && h[9] == 'E' && h[10] == 'B' && h[11] == 'P') {
            return "webp";
        }
        return null;
    }
}
