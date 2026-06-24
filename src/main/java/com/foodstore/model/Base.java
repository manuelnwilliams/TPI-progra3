package com.foodstore.model;

import jakarta.persistence.*;
import java.time.LocalDateTime;

/**
 * Clase base mapeada: no genera tabla propia,
 * sus atributos se heredan en cada entidad hija.
 */
@MappedSuperclass
public abstract class Base {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)  // AUTO_INCREMENT en la BD
    @Column(name = "id")
    private Long id;

    @Column(name = "eliminado", nullable = false)
    private boolean eliminado;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;

    // Constructor por defecto requerido por JPA
    protected Base() {
        this.eliminado = false;
        this.createdAt = LocalDateTime.now();
    }

    public Long getId()                   { return id; }
    public boolean isEliminado()          { return eliminado; }
    public LocalDateTime getCreatedAt()   { return createdAt; }
    public void setEliminado(boolean e)   { this.eliminado = e; }
}
