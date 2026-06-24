package com.foodstore.repository;

import com.foodstore.model.Categoria;

/**
 * Repositorio especifico para la entidad Categoria.
 * Hereda todo el CRUD de BaseRepository<Categoria>.
 * No requiere metodos adicionales segun HU-02.
 *
 * Uso:
 *   CategoriaRepository repo = new CategoriaRepository();
 *   repo.guardar(categoria);
 *   repo.listarActivos();
 *   repo.buscarPorId(1L);
 *   repo.eliminarLogico(1L);
 */
public class CategoriaRepository extends BaseRepository<Categoria> {

    // HU-02 - Criterio 1: llama a super con Categoria.class
    public CategoriaRepository() {
        super(Categoria.class);
    }
}
