package io.github.jarlh19.tienda.inventario.repository;

import io.github.jarlh19.tienda.inventario.model.Producto;
import jakarta.persistence.LockModeType;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ProductoRepository extends JpaRepository<Producto, Long> {

    /** Bloquea la fila hasta el fin de la transacción: dos pedidos no pueden vender la misma última unidad. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select p from Producto p where p.id = :id")
    Optional<Producto> buscarParaActualizar(@Param("id") Long id);

    /**
     * Compara sin tildes ni mayúsculas. El texto debe llegar ya normalizado. Usa locate y no like
     * para que un "%" escrito por el usuario se busque como texto y no como comodín.
     */
    @Query("""
            select p from Producto p
            where locate(:texto, lower(function('translate', p.nombre, 'áéíóúüñÁÉÍÓÚÜÑ', 'aeiouunAEIOUUN'))) > 0
            order by p.id
            """)
    List<Producto> buscarPorNombre(@Param("texto") String texto);
}
