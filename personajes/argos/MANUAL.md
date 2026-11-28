# Argos · Manual maestro del personaje

## Objetivo
Reproducir siempre el mismo personaje a partir de las imágenes de referencia (`hojas/`), permitiendo modificar libremente sus poses, expresiones, movimientos y ángulos de cámara.

## Identidad visual
Perrito caricaturesco estilo kawaii, de apariencia Shiba Inu, con cabeza grande, cuerpo pequeño y rechoncho, patas cortas y cola gruesa enrollada.

## Apariencia
- Pelaje naranja intenso.
- Zonas crema en hocico, mejillas, pecho, vientre y patas.
- Orejas triangulares y erguidas.
- Ojos grandes, redondos y oscuros.
- Nariz pequeña de color oscuro.
- Boca pequeña y expresiva.
- Cola gruesa y curvada.
- Contornos marrón oscuro, gruesos y uniformes.
- Collar rojo permanente con placa circular dorada.

## Estilo gráfico
Ilustración kawaii 2D, formas redondeadas, sombreado suave, colores cálidos, líneas limpias y proporciones caricaturescas (2.5 cabezas de alto × 1.5 cabezas de ancho).

## Reglas de consistencia
1. No modificar la identidad ni la especie del personaje.
2. No cambiar los colores del pelaje.
3. No cambiar la forma de las orejas.
4. No alargar las patas ni adelgazar el cuerpo.
5. No modificar la forma característica de la cola.
6. Mantener el collar rojo y la placa dorada.
7. Conservar el mismo estilo de ojos, nariz y boca.
8. Respetar las proporciones originales en todas las vistas.
9. Las expresiones deben cambiar sin alterar la estructura de la cara.
10. Las poses deben respetar la anatomía y las articulaciones.
11. Mantener el mismo grosor de contorno y tratamiento de sombras.
12. No introducir accesorios adicionales salvo que se soliciten.

## Libertad de movimiento
Se permite modificar: posición de cabeza y cuello, orientación de las orejas, dirección de los ojos, expresión de la boca, posición individual de las cuatro patas, inclinación y torsión del cuerpo, curvatura y movimiento de la cola, y posición del personaje respecto a la cámara.

## Instrucción prioritaria
Las imágenes de referencia originales tienen prioridad sobre cualquier interpretación artística. Si existe un conflicto entre una pose solicitada y la apariencia del personaje, conservar la apariencia y adaptar la pose. El resultado debe parecer siempre el mismo personaje dibujado por el mismo ilustrador.

## Cómo se anima con código (gratis)
- Las poses se **recortan tal cual** de las hojas (`codigo/recortar_poses.py`): se quita solo el fondo claro que toca la orilla (el crema del personaje se conserva) y se deja la figura más grande del recorte.
- Las poses quedan en `poses/` con fondo transparente y se animan en Remotion (`codigo/ArgosMov.tsx`, `codigo/ArgosSprites.tsx`): ciclos de cuadros (correr), cambio de pose, saltos en arco, rodar, estirar y aplastar, respirar, efectos (polvo, z, lágrimas).
- Los cuadros que miran a la izquierda se voltean (`flip`) cuando avanza a la derecha.
- Para mover partes sueltas (orejas, cola, patas) hace falta pedir poses intermedias a la herramienta que creó las hojas, o redibujarlo por piezas.
