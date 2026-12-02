-- Migration non destructive pour la gestion des emprunts.
-- À exécuter une seule fois dans la base library.
USE library;

CREATE TABLE IF NOT EXISTS emprunts (
    id_emprunt INT NOT NULL AUTO_INCREMENT,
    id_utilisateur INT NOT NULL,
    id_livre INT NOT NULL,
    date_emprunt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    date_retour_prevue DATE NOT NULL,
    date_retour_effective DATETIME NULL,
    PRIMARY KEY (id_emprunt),
    INDEX idx_emprunts_utilisateur (id_utilisateur),
    INDEX idx_emprunts_livre_actif (id_livre, date_retour_effective),
    CONSTRAINT fk_emprunts_utilisateur
        FOREIGN KEY (id_utilisateur) REFERENCES utilisateurs (id)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT fk_emprunts_livre
        FOREIGN KEY (id_livre) REFERENCES livres (id)
        ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
