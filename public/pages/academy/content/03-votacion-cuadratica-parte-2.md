---
library: "Logodemocracia"
folder: "El Modelo"
title: "3. Votación Cuadrática (2/2)"
tags:
- votacion-cuadratica
- voto-cuadratico
- academia
- fundamentos
- democracia-aumentada
- deliberacion
- inteligencia-colectiva
---
<div align="justify">

# Votación Cuadrática — parte 2 de 2

*Viene de: «Votación Cuadrática (1/2)».*

## 4. Interpretación Estadística y Agregación

### 4.1 Fórmula para Calcular el Resultado Agregado
Dado un conjunto de votos emitidos $\{v_1, v_2, \dots, v_N\}$ y los costes asociados $C_i = v_i^2$:

* **Resultado Neto de Votos ($V_{\text{total}}$):**
  $$V_{\text{total}} = \sum_{i=1}^{N} v_i$$
* **Decisión Social Final ($X$):**
  $$X = \begin{cases} 1 & \text{si } V_{\text{total}} > 0 \\ 0 & \text{si } V_{\text{total}} \le 0 \end{cases}$$
* **Coste / Recaudación Total ($C_{\text{total}}$):**
  $$C_{\text{total}} = \sum_{i=1}^{N} v_i^2$$
* **Estimador de la Intensidad Media Ponderada ($\bar{u}_{\text{est}}$):**
  $$\bar{u}_{\text{est}} = \frac{1}{\alpha N} \sum_{i=1}^{N} v_i = \frac{\bar{v}}{\alpha}$$
  donde $\bar{v} = \frac{1}{N} \sum v_i$ es la media muestral de los votos emitidos y $\alpha = \frac{p'}{2}$.

### 4.2 Relación con la Regla de la Mayoría y Propiedades Asintóticas
Mientras que la regla de la mayoría ordinaria aproxima la **mediana** de las preferencias ignorando la magnitud de los valores, la Votación Cuadrática agrega linealmente las intensidades para estimar la **media poblacional** del bienestar.

**Propiedad Asintótica:** Conforme el número de votantes crece ($N \to \infty$), la probabilidad de tomar la decisión socialmente eficiente (aquella que maximiza $\sum u_i$) bajo QV tiende a $1$, cumpliendo la Ley de los Grandes Números sobre la distribución muestral de las intensidades reales.

### 4.3 Interpretación Estadística
Estadísticamente, el mecanismo de agregación en QV funciona como un estimador insesgado de la media del bienestar social. Cada voto $v_i$ actúa como una muestra ruidosa de la intensidad subyacente $u_i$. Al sumar los votos $V_{\text{total}}$, la varianza individual del ruido se reduce a un ritmo $O(1/\sqrt{N})$, permitiendo que la señal agregada $V_{\text{total}}$ responda con precisión al signo del verdadero promedio del bienestar cívico $\mathbb{E}[u]$.

---

## 5. Supuestos y Límites Matemáticos

### 5.1 Supuestos sobre la Distribución de Preferencias
La validez del Teorema de Revelación en QV requiere los siguientes supuestos teóricos:

* **Preferencias Cuasilineales:** La función de utilidad del agente debe ser separable aditivamente y lineal en dinero o tokens: $U_i(x, c_i) = u_i \cdot x - c_i$. Esto evita que los efectos de riqueza distorsionen la disposición marginal a pagar.
* **Valoraciones i.i.d.:** Se asume que las intensidades $u_i$ son independientes e idénticamente distribuidas con varianza finita.

### 5.2 Comportamiento bajo Preferencias No Lineales
Si los agentes presentan **aversión al riesgo** o utilidad marginal decreciente respecto a los tokens/riqueza (p. ej. utilidad logarítmica $U(w) = \ln w$), la tasa marginal de sustitución entre votos y dinero varía según el patrimonio del ciudadano. Un ciudadano con bajos recursos percibirá un coste de utilidad real mayor por cada token gastado que un ciudadano adinerado, distorsionando la relación $v_i \propto u_i$ e introduciendo un sesgo si no se provee una asignación equitativa y no transferible de tokens.

### 5.3 Condiciones de Equilibrio de Nash y sus Limitaciones
En entornos prácticos, el equilibrio de Nash teórico enfrenta tres limitaciones estructurales:

1. **Colusión (Carteles de Votantes):**
   Si $k$ agentes con idéntica preferencia $u$ coordinan sus votos para emitir un total de $V$ unidades, el coste para un solo votante aislado sería $V^2$. Si el grupo se reparte la compra asignando $v = V/k$ a cada miembro, el coste total del grupo se reduce a:
   $$\text{Costo Grupo} = k \cdot \left(\frac{V}{k}\right)^2 = \frac{V^2}{k}$$
   La colusión reduce el coste por un factor de $1/k$, distorsionando el peso de los bloques organizados.
2. **Ataques Sybil (Identidades Falsas Múltiples):**
   Es la consecuencia directa del problema de colusión: un único individuo que cree $k$ identidades falsas puede fragmentar su voto $V$ entre sus $k$ cuentas, pagando solo $V^2/k$. La prevención matemática de este ataque requiere mecanismos strictly estrictos de Identidad Digital Única o Proof of Personhood.
3. **Voto Estratégico e Información Asimétrica:**
   Si existe información perfecta sobre las intenciones del resto (ej. mediante encuestas precisas), votantes con intensidades bajas pueden hacer *free-riding* confiando en los votos ajenos, o inflar desproporcionadamente su gasto en escenarios con alta incertidumbre.

---

## 6. Integración en el Modelo LogoDemocracia

En el modelo de LogoDemocracia, la Votación Cuadrática constituye el motor matemático central para la agregación de preferencias en la asignación de presupuestos participativos, la priorización de la agenda legislativa en el Congreso Virtual y el balance ponderado entre las recomendaciones del Panel de Expertos y la voluntad cívica. Al reemplazar las votaciones binarias polarizantes por una medición precisa de la intensidad ciudadana, LogoDemocracia asegura decisiones que optimizan el bienestar colectivo.

Este documento contiene los fundamentos matemáticos completos. El Rey Filósofo (Tutor Cognitivo de IA) está diseñado para traducir estos conceptos a niveles de abstracción adecuados para cada ciudadano, utilizando ejemplos interactivos, simulaciones y preguntas guiadas. La experiencia de aprendizaje no requiere que el ciudadano memorice las demostraciones, sino que comprenda sus implicaciones prácticas.

</div>
