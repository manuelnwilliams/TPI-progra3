package com.foodstore.repository;

import com.foodstore.model.Producto;
import jakarta.persistence.EntityManager;
import jakarta.persistence.TypedQuery;

import java.util.List;

/**
 * Repositorio especifico para la entidad Producto.
 * Hereda el CRUD de BaseRepository<Producto> y agrega
 * la consulta JPQL buscarPorCategoria (HU-09).
 */
public class ProductoRepository extends BaseRepository<Producto> {

    public ProductoRepository() {
        super(Producto.class);
    }

    /**
     * HU-09 | Busca todos los productos activos que pertenecen a una categoria.
     *
     * CONSULTA JPQL:
     *   - "SELECT p FROM Producto p"          → recorre la tabla productos
     *   - "WHERE p.categoria.id = :categoriaId"→ filtra por FK categoria_id (relacion @ManyToOne)
     *   - "AND p.eliminado = false"            → excluye productos dados de baja logica
     *
     * Nota: tras el fix C6, Producto tiene @ManyToOne Categoria (FK directa),
     * por lo que ya no se necesita JOIN con tabla intermedia.
     * Se usa TypedQuery<Producto> sin casteos manuales (HU-09 criterio 3).
     *
     * @param categoriaId ID de la categoria a consultar
     * @return lista de productos activos de esa categoria (puede ser vacia)
     */
    public List<Producto> buscarPorCategoria(Long categoriaId) {
        EntityManager em = emf.createEntityManager();
        try {
            String jpql = "SELECT p FROM Producto p " +
                          "WHERE p.categoria.id = :categoriaId " +
                          "AND p.eliminado = false";

            TypedQuery<Producto> query = em.createQuery(jpql, Producto.class);
            query.setParameter("categoriaId", categoriaId);
            return query.getResultList();
        } finally {
            em.close();
        }
    }
}
