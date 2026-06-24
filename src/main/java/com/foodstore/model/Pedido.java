package com.foodstore.model;

import com.foodstore.enums.Estado;
import com.foodstore.enums.FormaPago;
import com.foodstore.interfaces.Calculable;
import jakarta.persistence.*;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

/**
 * Pedido es la entidad central del sistema.
 *
 * Relaciones:
 *  @ManyToOne Usuario   → muchos pedidos por usuario (FK usuario_id)
 *  @OneToMany DetallePedido → un pedido tiene muchos detalles (mappedBy)
 *
 * Implementa Calculable → calcula el total usando Stream.
 */
@Entity
@Table(name = "pedidos")
public class Pedido extends Base implements Calculable {

    @Column(name = "fecha", nullable = false)
    private LocalDate fecha;

    // Enum persistido como texto legible ("PENDIENTE", "CONFIRMADO", etc.)
    @Enumerated(EnumType.STRING)
    @Column(name = "estado", nullable = false, length = 20)
    private Estado estado;

    @Column(name = "total")
    private Double total;

    @Enumerated(EnumType.STRING)
    @Column(name = "forma_pago", nullable = false, length = 20)
    private FormaPago formaPago;

    // FK → tabla usuarios
    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "usuario_id", nullable = false)
    private Usuario usuario;

    /**
     * @OneToMany bidireccional:
     *  - mappedBy="pedido"  → el dueño de la FK es DetallePedido
     *  - cascade ALL        → al persistir Pedido se persisten sus detalles
     *  - orphanRemoval      → al quitar un detalle de la lista se borra de la BD
     */
    @OneToMany(mappedBy = "pedido",
               cascade = CascadeType.ALL,
               orphanRemoval = true,
               fetch = FetchType.EAGER)
    private List<DetallePedido> detalles = new ArrayList<>();

    public Pedido() {}

    public Pedido(Usuario usuario, FormaPago formaPago) {
        super();
        this.fecha = LocalDate.now();
        this.estado = Estado.PENDIENTE;
        this.total = 0.0;
        this.formaPago = formaPago;
        this.usuario = usuario;
    }

    // ------------------------------------------------------------------
    // EJERCICIO 1 (TP Funcional): calcularTotal con Stream
    // ------------------------------------------------------------------
    @Override
    public void calcularTotal() {
        this.total = detalles.stream()
                .mapToDouble(DetallePedido::getSubtotal)
                .sum();
    }

    // ------------------------------------------------------------------
    // Métodos de negocio (del UML original)
    // ------------------------------------------------------------------
    public void addDetallePedido(int cantidad, Producto producto) {
        Optional<DetallePedido> existente = findDetallePedidoByProducto(producto);
        if (existente.isPresent()) {
            existente.get().setCantidad(existente.get().getCantidad() + cantidad);
        } else {
            this.detalles.add(new DetallePedido(cantidad, producto, this));
        }
        calcularTotal();
    }

    public Optional<DetallePedido> findDetallePedidoByProducto(Producto producto) {
        return detalles.stream()
                .filter(d -> d.getProducto().getId().equals(producto.getId()))
                .findFirst();
    }

    public void deleteDetallePedidoByProducto(Producto producto) {
        detalles.removeIf(d -> d.getProducto().getId().equals(producto.getId()));
        calcularTotal();
    }

    // Getters / Setters
    public LocalDate getFecha()              { return fecha; }
    public Estado getEstado()                { return estado; }
    public Double getTotal()                 { return total; }
    public FormaPago getFormaPago()          { return formaPago; }
    public Usuario getUsuario()              { return usuario; }
    public List<DetallePedido> getDetalles() { return detalles; }

    public void setEstado(Estado estado)     { this.estado = estado; }
    public void setTotal(Double total)       { this.total = total; }

    @Override
    public String toString() {
        return String.format(
            "Pedido{id=%d, usuario='%s %s', fecha=%s, estado=%s, formaPago=%s, total=$%.2f, items=%d}",
            getId(), usuario.getNombre(), usuario.getApellido(),
            fecha, estado, formaPago, total, detalles.size());
    }
}
