package com.foodstore.persistence;

import jakarta.persistence.EntityManager;
import jakarta.persistence.EntityManagerFactory;
import jakarta.persistence.Persistence;

/**
 * Clase utilitaria que gestiona el EntityManagerFactory.
 * Patrón Singleton: solo se crea UNA fábrica por toda la aplicación.
 */
public class JPAUtil {

    private static final String PERSISTENCE_UNIT = "foodstore-pu";
    private static EntityManagerFactory emf;

    // Constructor privado → no se puede instanciar
    private JPAUtil() {}

    /**
     * Devuelve (o crea) el EntityManagerFactory.
     * Lee la configuración desde META-INF/persistence.xml
     */
    public static EntityManagerFactory getEntityManagerFactory() {
        if (emf == null || !emf.isOpen()) {
            emf = Persistence.createEntityManagerFactory(PERSISTENCE_UNIT);
        }
        return emf;
    }

    /**
     * Crea un nuevo EntityManager para cada operación/sesión.
     * Cada EM tiene su propio contexto de persistencia.
     */
    public static EntityManager getEntityManager() {
        return getEntityManagerFactory().createEntityManager();
    }

    /**
     * Cierra la fábrica al terminar la aplicación.
     * Libera conexiones y recursos de Hibernate.
     */
    public static void close() {
        if (emf != null && emf.isOpen()) {
            emf.close();
        }
    }
}
