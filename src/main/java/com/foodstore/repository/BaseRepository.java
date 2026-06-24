package com.foodstore.repository;

import com.foodstore.persistence.JPAUtil;
import jakarta.persistence.EntityManager;
import jakarta.persistence.EntityManagerFactory;
import jakarta.persistence.TypedQuery;

import java.util.List;
import java.util.Optional;

/**
 * Repositorio generico abstracto.
 * Contiene las 4 operaciones CRUD comunes para cualquier entidad.
 * Cada subclase le pasa su Class<T> por constructor (ej: Categoria.class).
 *
 * Patron: cada metodo abre su propio EntityManager y lo cierra en finally.
 */
public abstract class BaseRepository<T> {

    // Tipo de entidad que gestiona este repositorio (ej: Categoria.class)
    protected final Class<T> clazz;

    // Fabrica de EntityManagers, obtenida una sola vez desde JPAUtil
    protected final EntityManagerFactory emf;

    /**
     * Constructor que reciben los repositorios hijos.
     * @param clazz la clase de la entidad (ej: Categoria.class)
     */
    protected BaseRepository(Class<T> clazz) {
        this.clazz = clazz;
        this.emf = JPAUtil.getEntityManagerFactory();
    }

    // ------------------------------------------------------------------
    // HU-01 - Criterio 1: guardar con merge(), transaccion propia
    // ------------------------------------------------------------------
    /**
     * Persiste una entidad nueva o actualiza una existente usando merge().
     * Si la entidad tiene ID, Hibernate hace UPDATE; si no, hace INSERT.
     * Abre su propia transaccion y hace rollback ante cualquier error.
     *
     * @param entity la entidad a guardar o actualizar
     * @return la entidad administrada (con ID generado si es nueva)
     */
    public T guardar(T entity) {
        EntityManager em = emf.createEntityManager();
        try {
            em.getTransaction().begin();
            T resultado = em.merge(entity);   // merge: INSERT si no tiene ID, UPDATE si tiene
            em.getTransaction().commit();
            return resultado;
        } catch (Exception e) {
            if (em.getTransaction().isActive()) {
                em.getTransaction().rollback();  // deshace cambios ante cualquier error
            }
            throw new RuntimeException("Error al guardar entidad: " + e.getMessage(), e);
        } finally {
            em.close();  // HU-01 - Criterio 5: siempre cerrar el EntityManager
        }
    }

    // ------------------------------------------------------------------
    // HU-01 - Criterio 2: buscarPorId con Optional
    // ------------------------------------------------------------------
    /**
     * Busca una entidad por su clave primaria.
     *
     * @param id la clave primaria
     * @return Optional.of(entidad) si existe, Optional.empty() si no
     */
    public Optional<T> buscarPorId(Long id) {
        EntityManager em = emf.createEntityManager();
        try {
            T entidad = em.find(clazz, id);   // find() devuelve null si no existe
            return Optional.ofNullable(entidad);
        } finally {
            em.close();
        }
    }

    // ------------------------------------------------------------------
    // HU-01 - Criterio 3: listarActivos con JPQL WHERE eliminado = false
    // ------------------------------------------------------------------
    /**
     * Lista todas las entidades activas (eliminado = false).
     * Usa el nombre simple de la clase para construir la consulta JPQL
     * (ej: "SELECT e FROM Categoria e WHERE e.eliminado = false").
     *
     * @return lista de entidades no eliminadas
     */
    public List<T> listarActivos() {
        EntityManager em = emf.createEntityManager();
        try {
            // Se usa el nombre simple de la clase como nombre de entidad en JPQL
            String nombreEntidad = clazz.getSimpleName();
            String jpql = "SELECT e FROM " + nombreEntidad + " e WHERE e.eliminado = false";
            TypedQuery<T> query = em.createQuery(jpql, clazz);
            return query.getResultList();
        } finally {
            em.close();
        }
    }

    // ------------------------------------------------------------------
    // HU-01 - Criterio 4: eliminarLogico, retorna boolean
    // ------------------------------------------------------------------
    /**
     * Baja logica: establece eliminado = true sin borrar el registro de la BD.
     * Retorna true si encontro y proceso el registro, false si no existe.
     *
     * @param id el ID de la entidad a dar de baja
     * @return true si se realizo la baja, false si no se encontro el registro
     */
    public boolean eliminarLogico(Long id) {
        EntityManager em = emf.createEntityManager();
        try {
            T entidad = em.find(clazz, id);
            if (entidad == null) {
                return false;   // no existe el registro
            }

            // Verificar si ya esta dado de baja mediante reflection
            // (todos heredan de Base que tiene isEliminado())
            com.foodstore.model.Base base = (com.foodstore.model.Base) entidad;
            if (base.isEliminado()) {
                return false;   // ya estaba dado de baja
            }

            em.getTransaction().begin();
            base.setEliminado(true);
            em.merge(base);
            em.getTransaction().commit();
            return true;
        } catch (Exception e) {
            if (em.getTransaction().isActive()) {
                em.getTransaction().rollback();
            }
            throw new RuntimeException("Error al eliminar logicamente: " + e.getMessage(), e);
        } finally {
            em.close();
        }
    }
}
