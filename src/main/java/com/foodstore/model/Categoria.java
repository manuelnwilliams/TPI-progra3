package com.foodstore.model;

import jakarta.persistence.*;
import java.util.ArrayList;
import java.util.List;

/**
 * C6 FIX — Se agrega @OneToMany para que Categoria navegue a sus Productos.
 *
 * La devolución indicó que faltaba la navegabilidad 1..m desde el lado Categoria.
 * Ahora Categoria tiene una colección de Productos (mappedBy="categoria"),
 * siendo Producto el dueño de la FK (categoria_id).
 */
@Entity
@Table(name = "categorias")
public class Categoria extends Base {

    @Column(name = "nombre", nullable = false, length = 100)
    private String nombre;

    @Column(name = "descripcion", length = 255)
    private String descripcion;

    /**
     * C6 — @OneToMany: una Categoria agrupa muchos Productos.
     * mappedBy="categoria" → el dueño de la FK es Producto.
     * FetchType.LAZY → no carga los productos hasta que se acceda explícitamente.
     */
    @OneToMany(mappedBy = "categoria", fetch = FetchType.LAZY)
    private List<Producto> productos = new ArrayList<>();

    public Categoria() {}

    public Categoria(String nombre, String descripcion) {
        super();
        this.nombre = nombre;
        this.descripcion = descripcion;
    }

    public String getNombre()           { return nombre; }
    public String getDescripcion()      { return descripcion; }
    public List<Producto> getProductos(){ return productos; }

    public void setNombre(String n)       { this.nombre = n; }
    public void setDescripcion(String d)  { this.descripcion = d; }

    @Override
    public String toString() {
        return "Categoria{id=" + getId() + ", nombre='" + nombre + "'}";
    }
}
