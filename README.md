# Food Store — Parcial JPA

## Descripción
Aplicación de consola que implementa un ABM completo de **Categorías** y **Productos** usando
**Java Persistence API (JPA)** con Hibernate como proveedor y H2 como base de datos embebida.

Extiende el Trabajo Práctico Integrador de la Unidad 8 agregando la capa de repositorios
genéricos y un menú interactivo de consola.

---

## Archivos nuevos (no se modificó ninguna clase del TP base)

| Archivo | Paquete | Descripción |
|---|---|---|
| `BaseRepository.java` | `repository` | CRUD genérico con `guardar`, `buscarPorId`, `listarActivos`, `eliminarLogico` |
| `CategoriaRepository.java` | `repository` | Extiende `BaseRepository<Categoria>` |
| `ProductoRepository.java` | `repository` | Extiende `BaseRepository<Producto>`, agrega `buscarPorCategoria` con JPQL |
| `Main.java` | `com.foodstore` | Menú de consola con ABM y reporte JPQL |

---

## Estructura del proyecto

```
src/main/java/com/foodstore/
├── model/          ← TP base (no modificado)
├── enums/          ← TP base (no modificado)
├── interfaces/     ← TP base (no modificado)
├── persistence/    ← TP base (JPAUtil, no modificado)
├── repository/     ← NUEVO: BaseRepository, CategoriaRepository, ProductoRepository
└── Main.java       ← NUEVO: menú de consola ABM
src/main/resources/META-INF/
└── persistence.xml ← TP base (no modificado)
```

---

## Instrucciones para ejecutar

### Requisitos
- Java 17 o superior
- Maven 3.8+
- IntelliJ IDEA (recomendado)

### Pasos

1. **Clonar / descomprimir** el proyecto
2. **Abrir** la carpeta `foodstore-jpa` en IntelliJ IDEA como proyecto Maven
3. Esperar que Maven descargue las dependencias (Hibernate 6 + H2)
4. **Ejecutar** `src/main/java/com/foodstore/Main.java`

### Desde terminal
```bash
cd foodstore-jpa
mvn compile
mvn exec:java -Dexec.mainClass="com.foodstore.Main"
```

> La base de datos H2 es **en memoria** — no requiere instalar ningún servidor externo.
> Las tablas se crean automáticamente al iniciar y se eliminan al cerrar (`create-drop`).

---

## Funcionalidades implementadas

### Menú Categorías
- **Alta**: solicita nombre (obligatorio) y descripción, muestra ID generado
- **Modificación**: lista activas, muestra valores actuales, campo vacío conserva valor
- **Baja lógica**: marca `eliminado = true`, confirma con nombre de la categoría
- **Listado**: muestra todas las categorías activas

### Menú Productos
- **Alta**: lista categorías activas para seleccionar, valida precio > 0 y stock ≥ 0
- **Modificación**: muestra valores actuales, valida precio y stock antes de actualizar
- **Baja lógica**: marca `eliminado = true`, confirma con nombre del producto
- **Listado**: muestra productos activos con su categoría

### Reportes
- **Productos por categoría**: consulta JPQL con `TypedQuery<Producto>` y parámetro nombrado `:categoriaId`
