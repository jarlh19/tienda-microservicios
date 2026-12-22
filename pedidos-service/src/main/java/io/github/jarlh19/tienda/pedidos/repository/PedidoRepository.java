package io.github.jarlh19.tienda.pedidos.repository;

import io.github.jarlh19.tienda.pedidos.model.EstadoPedido;
import io.github.jarlh19.tienda.pedidos.model.Pedido;
import java.time.Instant;
import java.util.Collection;
import java.util.List;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PedidoRepository extends JpaRepository<Pedido, Long> {

    /**
     * Trae las líneas con un join en la misma consulta. Sin esto, Hibernate hace una consulta por los
     * pedidos y otra más por cada pedido para leer sus líneas (el problema N+1).
     */
    @Override
    @EntityGraph(attributePaths = "lineas")
    List<Pedido> findAll(Sort orden);

    List<Pedido> findByEstadoAndActualizadoEnBefore(EstadoPedido estado, Instant limite);

    List<Pedido> findByEstadoInAndActualizadoEnBefore(Collection<EstadoPedido> estados, Instant limite);
}
