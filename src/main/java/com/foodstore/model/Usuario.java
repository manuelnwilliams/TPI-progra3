package com.foodstore.model;

import com.foodstore.enums.Rol;
import jakarta.persistence.*;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "usuarios")
public class Usuario extends Base {

    @Column(name = "nombre", nullable = false, length = 80)
    private String nombre;

    @Column(name = "apellido", nullable = false, length = 80)
    private String apellido;

    @Column(name = "mail", nullable = false, unique = true, length = 120)
    private String mail;

    @Column(name = "celular", length = 20)
    private String celular;

    @Column(name = "contrasena", nullable = false, length = 100)
    private String contrasena;

    // @Enumerated(STRING) guarda "ADMIN" / "USUARIO" en vez de 0/1
    @Enumerated(EnumType.STRING)
    @Column(name = "rol", nullable = false, length = 20)
    private Rol rol;

    /**
     * C5 — Relación 1..m Usuario → Pedido (navegabilidad desde el lado "uno")
     * mappedBy="usuario" indica que Pedido es el dueño de la FK.
     * Un Usuario puede tener muchos Pedidos.
     */
    @OneToMany(mappedBy = "usuario", fetch = FetchType.LAZY)
    private List<Pedido> pedidos = new ArrayList<>();

    public Usuario() {}

    public Usuario(String nombre, String apellido, String mail,
                   String celular, String contrasena, Rol rol) {
        super();
        this.nombre = nombre;
        this.apellido = apellido;
        this.mail = mail;
        this.celular = celular;
        this.contrasena = contrasena;
        this.rol = rol;
    }

    public String getNombre()    { return nombre; }
    public String getApellido()  { return apellido; }
    public String getMail()      { return mail; }
    public String getCelular()   { return celular; }
    public Rol getRol()          { return rol; }
    public List<Pedido> getPedidos() { return pedidos; }

    public void setNombre(String n)    { this.nombre = n; }
    public void setApellido(String a)  { this.apellido = a; }
    public void setMail(String m)      { this.mail = m; }
    public void setRol(Rol r)          { this.rol = r; }

    @Override
    public String toString() {
        return String.format("Usuario{id=%d, nombre='%s %s', mail='%s', rol=%s}",
                getId(), nombre, apellido, mail, rol);
    }
}
