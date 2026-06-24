package com.foodstore.model;

import jakarta.persistence.*;

/**
 * C6 FIX — Relación Categoria-Producto cambiada de @ManyToMany a @ManyToOne.
 *
 * La devolución indicó que la navegabilidad era incorrecta:
 * se esperaba que Categoria pudiera navegar a sus Productos (1..m),
 * no que Producto tuviera una lista de Categorias.
 *
 * Solución: Producto tiene @ManyToOne a Categoria (FK categoria_id),
 * y Categoria tiene @OneToMany(mappedBy="categoria").
 */
@Entity
@Table(name = "productos")
public class Producto extends Base {

    @Column(name = "nombre", nullable = false, length = 100)
    private String nombre;

    @Column(name = "precio", nullable = false)
    private Double precio;

    @Column(name = "descripcion", length = 255)
    private String descripcion;

    @Column(name = "stock", nullable = false)
    private int stock;

    @Column(name = "imagen", length = 200)
    private String imagen;

    @Column(name = "disponible", nullable = false)
    private Boolean disponible;

    /**
     * C6 — @ManyToOne: muchos Productos pertenecen a una Categoria.
     * Genera la columna FK "categoria_id" en la tabla productos.
     * Categoria es el lado "uno" → tiene @OneToMany(mappedBy="categoria").
     */
    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "categoria_id")
    private Categoria categoria;

    public Producto() {}

    public Producto(String nombre, Double precio, String descripcion,
                    int stock, String imagen, Boolean disponible) {
        super();
        this.nombre = nombre;
        this.precio = precio;
        this.descripcion = descripcion;
        this.stock = stock;
        this.imagen = imagen;
        this.disponible = disponible;
    }

    // Getters
    public String getNombre()      { return nombre; }
    public Double getPrecio()      { return precio; }
    public String getDescripcion() { return descripcion; }
    public int getStock()          { return stock; }
    public String getImagen()      { return imagen; }
    public Boolean getDisponible() { return disponible; }
    public Categoria getCategoria(){ return categoria; }

    // Setters
    public void setNombre(String n)      { this.nombre = n; }
    public void setPrecio(Double p)      { this.precio = p; }
    public void setDescripcion(String d) { this.descripcion = d; }
    public void setStock(int s)          { this.stock = s; }
    public void setImagen(String i)      { this.imagen = i; }
    public void setDisponible(Boolean d) { this.disponible = d; }
    public void setCategoria(Categoria c){ this.categoria = c; }

    @Override
    public String toString() {
        String catNombre = categoria != null ? categoria.getNombre() : "Sin categoria";
        return String.format("Producto{id=%d, nombre='%s', precio=$%.2f, stock=%d, categoria='%s'}",
                getId(), nombre, precio, stock, catNombre);
    }
}
