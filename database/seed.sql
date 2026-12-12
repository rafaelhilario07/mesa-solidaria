USE mesa_solidaria;

INSERT IGNORE INTO categoria (nome) VALUES
  ('Alimentos não perecíveis'),
  ('Higiene pessoal'),
  ('Limpeza'),
  ('Bebidas');

INSERT INTO item (id_categoria, nome, unidade) VALUES
  ((SELECT id_categoria FROM categoria WHERE nome = 'Alimentos não perecíveis'), 'Arroz', 'kg'),
  ((SELECT id_categoria FROM categoria WHERE nome = 'Alimentos não perecíveis'), 'Feijão', 'kg'),
  ((SELECT id_categoria FROM categoria WHERE nome = 'Alimentos não perecíveis'), 'Macarrão', 'pacote'),
  ((SELECT id_categoria FROM categoria WHERE nome = 'Alimentos não perecíveis'), 'Óleo de soja', 'litro'),
  ((SELECT id_categoria FROM categoria WHERE nome = 'Higiene pessoal'), 'Sabonete', 'unidade'),
  ((SELECT id_categoria FROM categoria WHERE nome = 'Higiene pessoal'), 'Creme dental', 'unidade'),
  ((SELECT id_categoria FROM categoria WHERE nome = 'Limpeza'), 'Detergente', 'unidade'),
  ((SELECT id_categoria FROM categoria WHERE nome = 'Limpeza'), 'Sabão em pó', 'kg'),
  ((SELECT id_categoria FROM categoria WHERE nome = 'Bebidas'), 'Leite integral', 'litro'),
  ((SELECT id_categoria FROM categoria WHERE nome = 'Bebidas'), 'Água mineral', 'litro');
  INSERT IGNORE INTO usuario (nome, email, senha) VALUES
  ('Voluntário Demonstração', 'voluntario@mesa.org', 'mesa123');