-- Aviso en la campanita por cada mensaje de chat recibido.
ALTER TABLE `Notification` MODIFY `type` ENUM('WISHLIST_MATCH', 'OFFER_RECEIVED', 'OFFER_ACCEPTED', 'OFFER_REJECTED', 'MATCH_FOUND', 'CHAT_MESSAGE') NOT NULL;
