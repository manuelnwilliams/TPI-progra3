package com.foodstore.model;

import jakarta.persistence.*;

/**
 * @ManyToOne con Producto:
 *   muchos DetallePedido pueden referenciar al mismo Producto
 *   → columna FK "producto_id" en la tabla "detalle_pedidos"
 */
@Entity
@Table(name = "detalle_pedidos")
public class DetallePedido extends Base {

    @Column(name = "cantidad", nullable = false)
    private int cantidad;

    @Column(name = "subtotal", nullable = false)
    private Double subtotal;

    // FK → tabla productos
    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "producto_id", nullable = false)
    private Producto producto;

    // FK → tabla pedidos (dueño de la relación bidireccional)
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "pedido_id", nullable = false)
    private Pedido pedido;

    public DetallePedido() {}

    public DetallePedido(int cantidad, Producto producto, Pedido pedido) {
        super();
        this.cantidad = cantidad;
        this.producto = producto;
        this.pedido = pedido;
        this.subtotal = producto.getPrecio() * cantidad;
    }

    public int getCantidad()      { return cantidad; }
    public Double getSubtotal()   { return subtotal; }
    public Producto getProducto() { return producto; }
    public Pedido getPedido()     { return pedido; }

    public void setCantidad(int cantidad) {
        this.cantidad = cantidad;
        this.subtotal = this.producto.getPrecio() * cantidad;
    }

    @Override
    public String toString() {
        return String.format("DetallePedido{id=%d, producto='%s', cantidad=%d, subtotal=$%.2f}",
                getId(), producto.getNombre(), cantidad, subtotal);
    }
}
