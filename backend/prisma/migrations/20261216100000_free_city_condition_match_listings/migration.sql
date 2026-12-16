-- Estado de 1 a 5 estrellas: se agrega POOR (1 estrella, "Malo").
ALTER TABLE `Listing` MODIFY `condition` ENUM('NEW', 'LIKE_NEW', 'GOOD', 'FAIR', 'POOR') NOT NULL DEFAULT 'GOOD';

-- País y ciudad como texto libre en cada publicación.
ALTER TABLE `Listing` ADD COLUMN `country` VARCHAR(191) NOT NULL DEFAULT '',
    ADD COLUMN `cityName` VARCHAR(191) NOT NULL DEFAULT '';

-- Rellenar con la ciudad que ya tenían enlazada.
UPDATE `Listing` l JOIN `City` c ON l.`cityId` = c.`id`
SET l.`country` = c.`country`, l.`cityName` = c.`name`;

-- El enlace a una ciudad conocida pasa a ser opcional.
ALTER TABLE `Listing` DROP FOREIGN KEY `Listing_cityId_fkey`;
ALTER TABLE `Listing` MODIFY `cityId` VARCHAR(191) NULL;
ALTER TABLE `Listing` ADD CONSTRAINT `Listing_cityId_fkey` FOREIGN KEY (`cityId`) REFERENCES `City`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- Artículos que originaron cada match.
ALTER TABLE `Match` ADD COLUMN `listingAId` VARCHAR(191) NULL,
    ADD COLUMN `listingBId` VARCHAR(191) NULL;

-- Rellenar matches existentes con el último "me gusta" cruzado de cada lado.
UPDATE `Match` m SET
  m.`listingAId` = (
    SELECT lk.`listingId` FROM `Like` lk JOIN `Listing` li ON li.`id` = lk.`listingId`
    WHERE lk.`likerId` = m.`userBId` AND li.`ownerId` = m.`userAId`
    ORDER BY lk.`createdAt` DESC LIMIT 1
  ),
  m.`listingBId` = (
    SELECT lk.`listingId` FROM `Like` lk JOIN `Listing` li ON li.`id` = lk.`listingId`
    WHERE lk.`likerId` = m.`userAId` AND li.`ownerId` = m.`userBId`
    ORDER BY lk.`createdAt` DESC LIMIT 1
  );

CREATE INDEX `Match_listingAId_idx` ON `Match`(`listingAId`);
CREATE INDEX `Match_listingBId_idx` ON `Match`(`listingBId`);

ALTER TABLE `Match` ADD CONSTRAINT `Match_listingAId_fkey` FOREIGN KEY (`listingAId`) REFERENCES `Listing`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE `Match` ADD CONSTRAINT `Match_listingBId_fkey` FOREIGN KEY (`listingBId`) REFERENCES `Listing`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
