package io.github.jarlh19.tienda.inventario.service;

import io.github.jarlh19.tienda.inventario.exception.ProductoNoEncontradoException;
import io.github.jarlh19.tienda.inventario.model.Producto;
import io.github.jarlh19.tienda.inventario.repository.ProductoRepository;
import java.text.Normalizer;
import java.util.List;
import java.util.Locale;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class ProductoService {

    private final ProductoRepository productos;

    /** @param nombre parte del nombre; si viene vacío o nulo, devuelve todo el catálogo */
    public List<Producto> listar(String nombre) {
        if (nombre == null || nombre.isBlank()) {
            return productos.findAll(Sort.by("id"));
        }
        return productos.buscarPorNombre(normalizar(nombre));
    }

    public Producto buscar(Long id) {
        return productos.findById(id).orElseThrow(() -> new ProductoNoEncontradoException(id));
    }

    /** " MECÁNICO " pasa a "mecanico": separa cada letra de su tilde y borra las tildes. */
    private static String normalizar(String texto) {
        return Normalizer.normalize(texto.strip(), Normalizer.Form.NFD)
                .replaceAll("\\p{M}", "")
                .toLowerCase(Locale.ROOT);
    }
}
