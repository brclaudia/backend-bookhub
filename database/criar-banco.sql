-- BookHub: cria o banco e as tabelas da modelagem.
-- Um banco só. Cada biblioteca é uma linha em empresa.
-- Charset utf8mb4 e collation utf8mb4_unicode_ci.

CREATE DATABASE IF NOT EXISTS bookhub
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE bookhub;

CREATE TABLE empresa (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  nome VARCHAR(150) NOT NULL,
  PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE perfil (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  codigo VARCHAR(20) NOT NULL,
  nome VARCHAR(40) NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uk_perfil_codigo (codigo)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE usuario (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  nome VARCHAR(150) NOT NULL,
  email VARCHAR(180) NOT NULL,
  senha_hash VARCHAR(255) NOT NULL,
  empresa_id INT UNSIGNED NOT NULL,
  perfil_id INT UNSIGNED NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uk_usuario_email (email),
  KEY idx_usuario_empresa (empresa_id),
  KEY idx_usuario_perfil (perfil_id),
  CONSTRAINT fk_usuario_empresa
    FOREIGN KEY (empresa_id) REFERENCES empresa (id),
  CONSTRAINT fk_usuario_perfil
    FOREIGN KEY (perfil_id) REFERENCES perfil (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE genero (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  nome VARCHAR(80) NOT NULL,
  empresa_id INT UNSIGNED NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uk_genero_empresa_nome (empresa_id, nome),
  CONSTRAINT fk_genero_empresa
    FOREIGN KEY (empresa_id) REFERENCES empresa (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE autor (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  nome VARCHAR(150) NOT NULL,
  empresa_id INT UNSIGNED NOT NULL,
  PRIMARY KEY (id),
  KEY idx_autor_empresa (empresa_id),
  CONSTRAINT fk_autor_empresa
    FOREIGN KEY (empresa_id) REFERENCES empresa (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE livro (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  titulo VARCHAR(200) NOT NULL,
  ano_publicacao INT UNSIGNED NOT NULL,
  descricao TEXT NOT NULL,
  empresa_id INT UNSIGNED NOT NULL,
  genero_id INT UNSIGNED NOT NULL,
  PRIMARY KEY (id),
  KEY idx_livro_empresa (empresa_id),
  KEY idx_livro_genero (genero_id),
  CONSTRAINT fk_livro_empresa
    FOREIGN KEY (empresa_id) REFERENCES empresa (id),
  CONSTRAINT fk_livro_genero
    FOREIGN KEY (genero_id) REFERENCES genero (id),
  CONSTRAINT ck_livro_ano CHECK (ano_publicacao > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE livro_autor (
  livro_id INT UNSIGNED NOT NULL,
  autor_id INT UNSIGNED NOT NULL,
  ordem INT UNSIGNED NOT NULL,
  PRIMARY KEY (livro_id, autor_id),
  KEY idx_livro_autor_autor (autor_id),
  CONSTRAINT fk_livro_autor_livro
    FOREIGN KEY (livro_id) REFERENCES livro (id) ON DELETE CASCADE,
  CONSTRAINT fk_livro_autor_autor
    FOREIGN KEY (autor_id) REFERENCES autor (id),
  CONSTRAINT ck_livro_autor_ordem CHECK (ordem >= 1)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE avaliacao (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  nota TINYINT UNSIGNED NOT NULL,
  comentario TEXT NULL,
  usuario_id INT UNSIGNED NOT NULL,
  livro_id INT UNSIGNED NOT NULL,
  empresa_id INT UNSIGNED NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uk_avaliacao_usuario_livro (usuario_id, livro_id),
  KEY idx_avaliacao_livro (livro_id),
  KEY idx_avaliacao_empresa (empresa_id),
  CONSTRAINT fk_avaliacao_usuario
    FOREIGN KEY (usuario_id) REFERENCES usuario (id),
  CONSTRAINT fk_avaliacao_livro
    FOREIGN KEY (livro_id) REFERENCES livro (id) ON DELETE CASCADE,
  CONSTRAINT fk_avaliacao_empresa
    FOREIGN KEY (empresa_id) REFERENCES empresa (id),
  CONSTRAINT ck_avaliacao_nota CHECK (nota BETWEEN 1 AND 5)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO perfil (id, codigo, nome) VALUES
  (1, 'admin', 'Admin'),
  (2, 'usuario', 'Usuário');
