package io.github.jarlh19.tienda.pedidos.service;

import static org.assertj.core.api.Assertions.assertThat;

import io.github.jarlh19.tienda.pedidos.model.LineaPedido;
import io.github.jarlh19.tienda.pedidos.model.Pedido;
import io.github.jarlh19.tienda.pedidos.repository.PedidoRepository;
import jakarta.persistence.EntityManager;
import jakarta.persistence.EntityManagerFactory;
import java.util.List;
import java.util.stream.IntStream;
import org.hibernate.SessionFactory;
import org.hibernate.stat.Statistics;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.orm.jpa.DataJpaTest;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.bean.override.mockito.MockitoBean;

/** Cuenta las consultas SQL con las estadísticas de Hibernate. */
@DataJpaTest(properties = "spring.jpa.properties.hibernate.generate_statistics=true")
@Import(PedidoService.class)
class PedidoServiceTest {

    @MockitoBean
    SagaPedido saga;

    @Autowired
    PedidoService servicio;

    @Autowired
    PedidoRepository pedidos;

    @Autowired
    EntityManager sesion;

    Statistics estadisticas;

    @BeforeEach
    void guardarCincoPedidosDeDosLineas() {
        List<LineaPedido> lineas = List.of(new LineaPedido(1L, 2), new LineaPedido(2L, 1));
        IntStream.rangeClosed(1, 5).forEach(i -> pedidos.save(Pedido.nuevo("Cliente " + i, lineas)));

        // Sin esto los pedidos saldrían de la memoria de la sesión y no se vería ninguna consulta.
        sesion.flush();
        sesion.clear();

        EntityManagerFactory fabrica = sesion.getEntityManagerFactory();
        estadisticas = fabrica.unwrap(SessionFactory.class).getStatistics();
        estadisticas.clear();
    }

    @Test
    void listarTraeLosPedidosConSusLineasEnUnaSolaConsulta() {
        List<Pedido> lista = servicio.listar();

        assertThat(lista).allSatisfy(pedido -> assertThat(pedido.getLineas()).hasSize(2));
        assertThat(estadisticas.getPrepareStatementCount()).isEqualTo(1);
    }

    @Test
    void listarNoRepiteLosPedidosDeVariasLineasYPoneLosRecientesPrimero() {
        List<Pedido> lista = servicio.listar();

        assertThat(lista).extracting(Pedido::getCliente)
                .containsExactly("Cliente 5", "Cliente 4", "Cliente 3", "Cliente 2", "Cliente 1");
    }
}
