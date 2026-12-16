-- Un trueque aceptado abre (o reutiliza) el match entre ambas personas.
ALTER TABLE `Match` ADD COLUMN `tradedAt` DATETIME(3) NULL,
    ADD COLUMN `offerId` VARCHAR(191) NULL,
    ADD COLUMN `tradePoints` INTEGER NULL;

CREATE UNIQUE INDEX `Match_offerId_key` ON `Match`(`offerId`);

ALTER TABLE `Match` ADD CONSTRAINT `Match_offerId_fkey` FOREIGN KEY (`offerId`) REFERENCES `Offer`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
