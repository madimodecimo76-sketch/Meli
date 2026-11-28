# MODELO OFICIAL – PERRITA KAWAII: Laika 🎀

Hembra. Hoja oficial: `hojas/laika-hoja.webp`. **La referencia original siempre tiene prioridad sobre la interpretación artística de la IA.**

## Identidad
- Cabeza grande, cuerpo pequeño, ojos grandes y brillantes.
- Orejas caídas color caramelo; pelaje blanco con manchas canela.

## Accesorios permanentes
- Moño rosa en la cabeza, collar turquesa y dije de corazón dorado.

## Estilo
- 2D, contornos gruesos color marrón oscuro y sombreado suave.

## Reglas
- No cambiar la forma de la cabeza, el patrón del pelaje, las orejas caídas, el moño, el collar, el dije, el tamaño y estilo de los ojos ni las proporciones.
- No hacerla realista. Debe mantener su identidad en todas las perspectivas.
- Se permite mover las patas, la cabeza, las orejas, la cola, los ojos y la boca.

## Cómo se anima con código
- `codigo/recortar_poses.py` recorta cada pose de la hoja sin redibujarla. Quita el fondo claro conectado al borde, conserva la figura más grande y exporta PNG transparente a 3x.
- `poses/`: frente, perfil-der, espalda, saluda, celebra, pensando, triste, de-pie, camina, corre, sentada, acostada, acostada-lado, boca-abajo, acurrucada, arriba, abajo, estira, rasca.
- `codigo/LaikaMov.tsx` (Remotion) anima las poses completas: estirar y aplastar, rebotes, arcos, giros y cambios de pose, con efectos como polvo, corazones, "?" y zzz. Las vistas de frente, perfil y espalda están dibujadas más grandes en la hoja; en pantalla se escalan a 0.8.
- Para mover partes sueltas (orejas, cola) hacen falta cuadros intermedios de la herramienta de imágenes, o redibujar a Laika por piezas.
