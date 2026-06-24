package com.foodstore;

import com.foodstore.model.Categoria;
import com.foodstore.model.Producto;
import com.foodstore.model.Usuario;
import com.foodstore.persistence.JPAUtil;
import com.foodstore.repository.CategoriaRepository;
import com.foodstore.repository.ProductoRepository;
import com.foodstore.enums.FormaPago;
import com.foodstore.enums.Rol;
import com.foodstore.model.Pedido;

import jakarta.persistence.EntityManager;
import java.util.List;
import java.util.Optional;
import java.util.Scanner;

/**
 * Clase principal — Parcial JPA.
 * Incluye correcciones de la devolución del TP base:
 *   C5:  Usuario navega a Pedidos (@OneToMany)
 *   C6:  Categoria navega a Productos (@OneToMany / @ManyToOne)
 *   C11: Update explícito de Producto demostrado en Main
 *   C14: Delete de Producto implementado (baja lógica via repositorio)
 */
public class Main {

    private static final CategoriaRepository categoriaRepo = new CategoriaRepository();
    private static final ProductoRepository  productoRepo  = new ProductoRepository();
    private static final Scanner scanner = new Scanner(System.in);

    public static void main(String[] args) {
        System.out.println("╔══════════════════════════════════════╗");
        System.out.println("║     FOOD STORE - Parcial JPA         ║");
        System.out.println("╚══════════════════════════════════════╝");

        // --- Demostración de correcciones C5, C11 y C14 al iniciar ---
        demoCorrecciones();

        int opcion;
        do {
            System.out.println("\n=== MENU PRINCIPAL ===");
            System.out.println("  1. Categorias");
            System.out.println("  2. Productos");
            System.out.println("  3. Reportes");
            System.out.println("  0. Salir");
            System.out.print("Seleccione: ");
            opcion = leerInt();

            switch (opcion) {
                case 1 -> menuCategorias();
                case 2 -> menuProductos();
                case 3 -> menuReportes();
                case 0 -> System.out.println("Hasta luego.");
                default -> System.out.println("Opcion invalida.");
            }
        } while (opcion != 0);

        JPAUtil.close();
    }

    // ══════════════════════════════════════════════════════════════════
    //  DEMO CORRECCIONES (C5, C11, C14) — se ejecuta al iniciar
    // ══════════════════════════════════════════════════════════════════
    private static void demoCorrecciones() {
        System.out.println("\n--- DEMO: Correcciones de la devolución ---");

        EntityManager em = JPAUtil.getEntityManager();
        em.getTransaction().begin();

        // Datos de prueba
        Categoria comidas  = new Categoria("Comidas", "Platos principales");
        Categoria bebidas  = new Categoria("Bebidas", "Gaseosas y jugos");
        em.persist(comidas);
        em.persist(bebidas);

        Producto pancho  = new Producto("Pancho",       250.0, "Clásico",    20, "", true);
        Producto coca    = new Producto("Coca-Cola",    350.0, "500ml",      15, "", true);
        Producto helado  = new Producto("Helado",       500.0, "2 bochas",    2, "", true);

        // C6: asignar categoria via setCategoria() (ManyToOne)
        pancho.setCategoria(comidas);
        coca.setCategoria(bebidas);
        helado.setCategoria(comidas);
        em.persist(pancho);
        em.persist(coca);
        em.persist(helado);

        Usuario juan = new Usuario("Juan", "Perez", "juan@mail.com",
                "3512345678", "pass123", Rol.USUARIO);
        em.persist(juan);

        Pedido pedido = new Pedido(juan, FormaPago.EFECTIVO);
        pedido.addDetallePedido(2, pancho);
        em.persist(pedido);

        em.getTransaction().commit();

        // --- C5: Usuario navega a sus Pedidos ---
        System.out.println("\n[C5] Pedidos del usuario '" + juan.getNombre() + "':");
        // Refrescar para cargar la coleccion lazy
        em.refresh(juan);
        juan.getPedidos().forEach(p ->
            System.out.println("   → Pedido #" + p.getId() + " | Total: $" + p.getTotal()));

        // --- C6: Categoria navega a sus Productos ---
        System.out.println("\n[C6] Productos en categoria '" + comidas.getNombre() + "':");
        em.refresh(comidas);
        comidas.getProductos().forEach(p ->
            System.out.println("   → " + p.getNombre() + " | $" + p.getPrecio()));

        em.close();

        // --- C11: Update explícito de Producto ---
        System.out.println("\n[C11] Actualizando precio del Pancho de $250 a $300...");
        Optional<Producto> opt = productoRepo.buscarPorId(pancho.getId());
        if (opt.isPresent()) {
            Producto p = opt.get();
            p.setPrecio(300.0);
            p.setStock(18);
            productoRepo.guardar(p);
            System.out.println("   Producto actualizado: " + productoRepo.buscarPorId(p.getId()).get());
        }

        // --- C14: Delete de Producto (baja lógica) ---
        System.out.println("\n[C14] Dando de baja al Helado (ID=" + helado.getId() + ")...");
        boolean bajado = productoRepo.eliminarLogico(helado.getId());
        System.out.println("   Baja logica realizada: " + bajado);
        System.out.println("   Productos activos en Comidas tras la baja:");
        productoRepo.buscarPorCategoria(comidas.getId())
                    .forEach(p -> System.out.println("   → " + p.getNombre()));

        System.out.println("\n--- Fin demo correcciones ---");
    }

    // ══════════════════════════════════════════════════════════════════
    //  MENU CATEGORIAS
    // ══════════════════════════════════════════════════════════════════
    private static void menuCategorias() {
        int opcion;
        do {
            System.out.println("\n--- CATEGORIAS ---");
            System.out.println("  1. Alta");
            System.out.println("  2. Modificacion");
            System.out.println("  3. Baja logica");
            System.out.println("  4. Listado");
            System.out.println("  0. Volver");
            System.out.print("Seleccione: ");
            opcion = leerInt();

            switch (opcion) {
                case 1 -> altaCategoria();
                case 2 -> modificarCategoria();
                case 3 -> bajaCategoria();
                case 4 -> listarCategorias();
                case 0 -> {}
                default -> System.out.println("Opcion invalida.");
            }
        } while (opcion != 0);
    }

    // HU-03: Alta de categoria
    private static void altaCategoria() {
        System.out.println("\n>> Alta de Categoria");
        System.out.print("Nombre: ");
        String nombre = scanner.nextLine().trim();
        if (nombre.isEmpty()) { System.out.println("ERROR: El nombre no puede estar vacio."); return; }
        System.out.print("Descripcion: ");
        String descripcion = scanner.nextLine().trim();
        Categoria nueva = new Categoria(nombre, descripcion);
        Categoria guardada = categoriaRepo.guardar(nueva);
        System.out.println("Categoria creada. ID generado: " + guardada.getId());
    }

    // HU-04: Modificacion de categoria
    private static void modificarCategoria() {
        System.out.println("\n>> Modificacion de Categoria");
        List<Categoria> activas = categoriaRepo.listarActivos();
        if (activas.isEmpty()) { System.out.println("No hay categorias activas."); return; }
        imprimirCategorias(activas);
        System.out.print("Ingrese el ID a modificar: ");
        Long id = leerLong();
        Optional<Categoria> opt = categoriaRepo.buscarPorId(id);
        if (opt.isEmpty() || opt.get().isEliminado()) {
            System.out.println("ERROR: No existe una categoria activa con ese ID."); return;
        }
        Categoria cat = opt.get();
        System.out.println("Valores actuales → Nombre: " + cat.getNombre() + " | Desc: " + cat.getDescripcion());
        System.out.println("(Dejar en blanco conserva el valor actual)");
        System.out.print("Nuevo nombre [" + cat.getNombre() + "]: ");
        String n = scanner.nextLine().trim();
        if (!n.isEmpty()) cat.setNombre(n);
        System.out.print("Nueva descripcion [" + cat.getDescripcion() + "]: ");
        String d = scanner.nextLine().trim();
        if (!d.isEmpty()) cat.setDescripcion(d);
        categoriaRepo.guardar(cat);
        System.out.println("Categoria actualizada.");
    }

    // HU-05: Baja logica de categoria
    private static void bajaCategoria() {
        System.out.println("\n>> Baja Logica de Categoria");
        List<Categoria> activas = categoriaRepo.listarActivos();
        if (activas.isEmpty()) { System.out.println("No hay categorias activas."); return; }
        imprimirCategorias(activas);
        System.out.print("Ingrese el ID a dar de baja: ");
        Long id = leerLong();
        Optional<Categoria> opt = categoriaRepo.buscarPorId(id);
        if (opt.isEmpty()) { System.out.println("ERROR: No existe una categoria con ese ID."); return; }
        String nombre = opt.get().getNombre();
        boolean r = categoriaRepo.eliminarLogico(id);
        if (r) System.out.println("Categoria '" + nombre + "' dada de baja.");
        else   System.out.println("ERROR: Ya estaba dada de baja.");
    }

    private static void listarCategorias() {
        System.out.println("\n>> Categorias activas");
        List<Categoria> activas = categoriaRepo.listarActivos();
        if (activas.isEmpty()) { System.out.println("No hay categorias activas."); return; }
        imprimirCategorias(activas);
    }

    // ══════════════════════════════════════════════════════════════════
    //  MENU PRODUCTOS
    // ══════════════════════════════════════════════════════════════════
    private static void menuProductos() {
        int opcion;
        do {
            System.out.println("\n--- PRODUCTOS ---");
            System.out.println("  1. Alta");
            System.out.println("  2. Modificacion");
            System.out.println("  3. Baja logica");
            System.out.println("  4. Listado");
            System.out.println("  0. Volver");
            System.out.print("Seleccione: ");
            opcion = leerInt();

            switch (opcion) {
                case 1 -> altaProducto();
                case 2 -> modificarProducto();
                case 3 -> bajaProducto();
                case 4 -> listarProductos();
                case 0 -> {}
                default -> System.out.println("Opcion invalida.");
            }
        } while (opcion != 0);
    }

    // HU-06: Alta de producto
    private static void altaProducto() {
        System.out.println("\n>> Alta de Producto");
        List<Categoria> categorias = categoriaRepo.listarActivos();
        if (categorias.isEmpty()) { System.out.println("ERROR: No hay categorias activas."); return; }
        imprimirCategorias(categorias);
        System.out.print("Seleccione el ID de la categoria: ");
        Long catId = leerLong();
        Optional<Categoria> catOpt = categoriaRepo.buscarPorId(catId);
        if (catOpt.isEmpty() || catOpt.get().isEliminado()) { System.out.println("ERROR: Categoria invalida."); return; }

        System.out.print("Nombre: ");
        String nombre = scanner.nextLine().trim();
        if (nombre.isEmpty()) { System.out.println("ERROR: Nombre vacio."); return; }
        System.out.print("Descripcion: ");
        String desc = scanner.nextLine().trim();
        System.out.print("Precio (> 0): ");
        double precio = leerDouble();
        if (precio <= 0) { System.out.println("ERROR: Precio invalido."); return; }
        System.out.print("Stock (>= 0): ");
        int stock = leerInt();
        if (stock < 0) { System.out.println("ERROR: Stock invalido."); return; }

        Producto nuevo = new Producto(nombre, precio, desc, stock, "", true);
        nuevo.setCategoria(catOpt.get());   // C6: usa setCategoria() (ManyToOne)
        Producto guardado = productoRepo.guardar(nuevo);
        System.out.println("Producto creado. ID: " + guardado.getId()
                + " | Categoria: " + catOpt.get().getNombre());
    }

    // HU-07 / C11: Modificacion de producto (update explícito)
    private static void modificarProducto() {
        System.out.println("\n>> Modificacion de Producto");
        List<Producto> activos = productoRepo.listarActivos();
        if (activos.isEmpty()) { System.out.println("No hay productos activos."); return; }
        imprimirProductos(activos);
        System.out.print("Ingrese el ID a modificar: ");
        Long id = leerLong();
        Optional<Producto> opt = productoRepo.buscarPorId(id);
        if (opt.isEmpty() || opt.get().isEliminado()) { System.out.println("ERROR: ID invalido."); return; }
        Producto prod = opt.get();

        System.out.println("Valores actuales → Nombre: " + prod.getNombre()
                + " | Precio: $" + prod.getPrecio() + " | Stock: " + prod.getStock());
        System.out.println("(Dejar en blanco conserva el valor actual)");

        System.out.print("Nuevo nombre [" + prod.getNombre() + "]: ");
        String n = scanner.nextLine().trim();
        if (!n.isEmpty()) prod.setNombre(n);

        System.out.print("Nuevo precio [" + prod.getPrecio() + "]: ");
        String ps = scanner.nextLine().trim();
        if (!ps.isEmpty()) {
            try {
                double p = Double.parseDouble(ps);
                if (p > 0) prod.setPrecio(p);
                else System.out.println("Precio invalido, se conserva el anterior.");
            } catch (NumberFormatException e) { System.out.println("Valor invalido."); }
        }

        System.out.print("Nuevo stock [" + prod.getStock() + "]: ");
        String ss = scanner.nextLine().trim();
        if (!ss.isEmpty()) {
            try {
                int s = Integer.parseInt(ss);
                if (s >= 0) prod.setStock(s);
                else System.out.println("Stock invalido, se conserva el anterior.");
            } catch (NumberFormatException e) { System.out.println("Valor invalido."); }
        }

        productoRepo.guardar(prod);
        System.out.println("Producto actualizado correctamente.");
    }

    // HU-08 / C14: Baja logica de producto
    private static void bajaProducto() {
        System.out.println("\n>> Baja Logica de Producto");
        List<Producto> activos = productoRepo.listarActivos();
        if (activos.isEmpty()) { System.out.println("No hay productos activos."); return; }
        imprimirProductos(activos);
        System.out.print("Ingrese el ID a dar de baja: ");
        Long id = leerLong();
        Optional<Producto> opt = productoRepo.buscarPorId(id);
        if (opt.isEmpty()) { System.out.println("ERROR: No existe producto con ese ID."); return; }
        String nombre = opt.get().getNombre();
        boolean r = productoRepo.eliminarLogico(id);
        if (r) System.out.println("Producto '" + nombre + "' dado de baja correctamente.");
        else   System.out.println("ERROR: '" + nombre + "' ya estaba dado de baja.");
    }

    private static void listarProductos() {
        System.out.println("\n>> Productos activos");
        List<Producto> activos = productoRepo.listarActivos();
        if (activos.isEmpty()) { System.out.println("No hay productos activos."); return; }
        imprimirProductos(activos);
    }

    // ══════════════════════════════════════════════════════════════════
    //  MENU REPORTES - HU-09
    // ══════════════════════════════════════════════════════════════════
    private static void menuReportes() {
        int opcion;
        do {
            System.out.println("\n--- REPORTES ---");
            System.out.println("  1. Productos por categoria (JPQL)");
            System.out.println("  0. Volver");
            System.out.print("Seleccione: ");
            opcion = leerInt();
            if (opcion == 1) reporteProductosPorCategoria();
            else if (opcion != 0) System.out.println("Opcion invalida.");
        } while (opcion != 0);
    }

    private static void reporteProductosPorCategoria() {
        System.out.println("\n>> Reporte: Productos por Categoria");
        List<Categoria> categorias = categoriaRepo.listarActivos();
        if (categorias.isEmpty()) { System.out.println("No hay categorias activas."); return; }
        imprimirCategorias(categorias);
        System.out.print("Seleccione el ID de la categoria: ");
        Long catId = leerLong();
        Optional<Categoria> catOpt = categoriaRepo.buscarPorId(catId);
        if (catOpt.isEmpty() || catOpt.get().isEliminado()) { System.out.println("ERROR: Categoria invalida."); return; }

        List<Producto> productos = productoRepo.buscarPorCategoria(catId);
        System.out.println("\nProductos activos en '" + catOpt.get().getNombre() + "':");
        if (productos.isEmpty()) { System.out.println("  No hay productos activos en esta categoria."); return; }

        System.out.printf("  %-5s %-25s %-12s %-8s%n", "ID", "Nombre", "Precio", "Stock");
        System.out.println("  " + "-".repeat(52));
        for (Producto p : productos) {
            System.out.printf("  %-5d %-25s $%-11.2f %-8d%n",
                    p.getId(), p.getNombre(), p.getPrecio(), p.getStock());
        }
    }

    // ══════════════════════════════════════════════════════════════════
    //  HELPERS
    // ══════════════════════════════════════════════════════════════════
    private static void imprimirCategorias(List<Categoria> lista) {
        System.out.printf("  %-5s %-20s %-30s%n", "ID", "Nombre", "Descripcion");
        System.out.println("  " + "-".repeat(57));
        for (Categoria c : lista)
            System.out.printf("  %-5d %-20s %-30s%n", c.getId(), c.getNombre(), c.getDescripcion());
    }

    private static void imprimirProductos(List<Producto> lista) {
        System.out.printf("  %-5s %-20s %-12s %-6s %-15s%n",
                "ID", "Nombre", "Precio", "Stock", "Categoria");
        System.out.println("  " + "-".repeat(60));
        for (Producto p : lista) {
            // C6: ahora usa getCategoria() (ManyToOne) en lugar de getCategorias().get(0)
            String cat = p.getCategoria() != null ? p.getCategoria().getNombre() : "-";
            System.out.printf("  %-5d %-20s $%-11.2f %-6d %-15s%n",
                    p.getId(), p.getNombre(), p.getPrecio(), p.getStock(), cat);
        }
    }

    private static int leerInt() {
        try { return Integer.parseInt(scanner.nextLine().trim()); }
        catch (NumberFormatException e) { return -1; }
    }
    private static Long leerLong() {
        try { return Long.parseLong(scanner.nextLine().trim()); }
        catch (NumberFormatException e) { return -1L; }
    }
    private static double leerDouble() {
        try { return Double.parseDouble(scanner.nextLine().trim()); }
        catch (NumberFormatException e) { return -1.0; }
    }
}
