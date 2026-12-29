/* Open Door Math: words. Mistake Museum exhibits, refreshers and screen text,
 * in English and Spanish. (Spanish to be reviewed by a colleague.)
 */
(function (root) {
  'use strict';

  var EXHIBITS = {
    12: {
      name: { en: 'The Great Log Split', es: 'La Gran Separación del Logaritmo' },
      wrong: 'log(a + b) = log a + log b',
      right: 'log(ab) = log a + log b',
      feels: {
        en: 'It looks just like distributing: 2(a + b) = 2a + 2b. But log is not a number you multiply by. It is a function, and functions do not distribute over sums.',
        es: 'Se parece a distribuir: 2(a + b) = 2a + 2b. Pero log no es un número que multiplica. Es una función, y las funciones no se distribuyen sobre sumas.'
      },
      tryIt: {
        en: 'Try it with numbers: log(10 + 10) = log 20 ≈ 1.301. But log 10 + log 10 = 1 + 1 = 2. Not the same!',
        es: 'Pruébalo con números: log(10 + 10) = log 20 ≈ 1.301. Pero log 10 + log 10 = 1 + 1 = 2. ¡No es lo mismo!'
      },
      catchIt: {
        en: 'Before you use a log rule, ask: is the inside a product, a quotient or a power? If it is a sum, no rule splits it.',
        es: 'Antes de usar una regla de logaritmos, pregúntate: ¿lo de adentro es un producto, un cociente o una potencia? Si es una suma, ninguna regla lo separa.'
      }
    },
    13: {
      name: { en: 'The Impostor Answer', es: 'La Respuesta Impostora' },
      wrong: { en: 'log_3(x) + log_3(x - 8) = 2  →  x = 9 or x = -1', es: 'log_3(x) + log_3(x - 8) = 2  →  x = 9 o x = -1' },
      right: { en: 'x = 9 only', es: 'solo x = 9' },
      feels: {
        en: 'Every step of the algebra was correct, and both answers came out clean. So why would one be wrong? Because squaring, multiplying out or combining logs can create answers the original equation never allowed.',
        es: 'Cada paso del álgebra fue correcto y ambas respuestas salieron limpias. ¿Por qué una estaría mal? Porque elevar al cuadrado, multiplicar o combinar logaritmos puede crear respuestas que la ecuación original nunca permitió.'
      },
      tryIt: {
        en: 'Put x = -1 back in: log_3(-1) is not defined. You cannot take the log of a negative number. x = -1 is an impostor.',
        es: 'Sustituye x = -1: log_3(-1) no está definido. No se puede sacar el logaritmo de un número negativo. x = -1 es un impostor.'
      },
      catchIt: {
        en: 'Before you celebrate, plug every answer into the ORIGINAL equation. Every log argument must be positive.',
        es: 'Antes de celebrar, sustituye cada respuesta en la ecuación ORIGINAL. Cada argumento de logaritmo debe ser positivo.'
      }
    },
    14: {
      name: { en: 'The Too-Early Round', es: 'El Redondeo Apresurado' },
      wrong: 't = 0.9 / 0.05 = 18.00',
      right: 't = ln(2.5) / 0.05 ≈ 18.33',
      feels: {
        en: 'Long decimals look messy, so rounding them right away feels tidy. But every early rounding throws away a little accuracy, and later steps make the error bigger.',
        es: 'Los decimales largos se ven desordenados, así que redondear enseguida parece ordenado. Pero cada redondeo temprano tira un poco de precisión, y los pasos siguientes agrandan el error.'
      },
      tryIt: {
        en: 'ln(2.5) = 0.91629... Rounded to 0.9, the answer becomes 18.00 years instead of 18.33. That is four months off!',
        es: 'ln(2.5) = 0.91629... Redondeado a 0.9, la respuesta queda en 18.00 años en vez de 18.33. ¡Son cuatro meses de diferencia!'
      },
      catchIt: {
        en: 'Round once, at the very end. Keep middle values in your calculator (use the ANS key or memory) instead of retyping short versions.',
        es: 'Redondea una sola vez, al final. Guarda los valores intermedios en la calculadora (usa la tecla ANS o la memoria) en vez de volver a escribir versiones cortas.'
      }
    },
    15: {
      name: { en: 'The Forgotten Compounding', es: 'El Interés Compuesto Olvidado' },
      wrong: { en: 'A = P(1 + rt)   or   A = P(1 + r)^t for monthly', es: 'A = P(1 + rt)   o   A = P(1 + r)^t para interés mensual' },
      right: { en: 'A = P(1 + r/n)^(nt), with n = 12 for monthly', es: 'A = P(1 + r/n)^(nt), con n = 12 para mensual' },
      feels: {
        en: '"Monthly" or "continuously" looks like a small detail tucked in the sentence. But it changes the formula, and the money.',
        es: '"Mensual" o "continuamente" parece un detalle pequeño escondido en la oración. Pero cambia la fórmula, y el dinero.'
      },
      tryIt: {
        en: '$5,000 at 6% for 10 years: simple interest gives $8,000.00, yearly compounding $8,954.24, monthly $9,096.98, and continuous $9,110.59.',
        es: '$5,000 al 6% por 10 años: el interés simple da $8,000.00, compuesto anual $8,954.24, mensual $9,096.98 y continuo $9,110.59.'
      },
      catchIt: {
        en: 'Underline the compounding word first. Monthly: n = 12. Quarterly: n = 4. Continuously: A = Pe^(rt). And change the percent to a decimal.',
        es: 'Subraya primero la palabra del interés compuesto. Mensual: n = 12. Trimestral: n = 4. Continuamente: A = Pe^(rt). Y cambia el porcentaje a decimal.'
      }
    }
  };

  var MORE_EXHIBITS = {
    en: ['The Lost Zero (dividing by x)', 'The Wrong-Way Shift', 'The Flip That Never Happened', 'The Inverse That Was a Reciprocal', 'The Hole Nobody Saw', 'and six more'],
    es: ['El Cero Perdido (dividir entre x)', 'El Desplazamiento al Revés', 'La Desigualdad que No Se Volteó', 'La Inversa que Era un Recíproco', 'El Hueco que Nadie Vio', 'y seis más']
  };

  // Each refresher has several quick-check questions. answer: an expression checked by value,
  // or a word (yes/no); places: how many decimal places a calculator answer needs.
  function Q(en, es, answer, whyEn, whyEs, places) { return { q: { en: en, es: es }, answer: answer, why: { en: whyEn, es: whyEs }, places: places }; }
  var REFRESHERS = {
    logs: {
      name: { en: 'What is a log?', es: '¿Qué es un logaritmo?' },
      intro: { en: 'A log answers one question: what power do I need? log_2(8) asks "2 to what power is 8?" The answer is 3, because 2^3 = 8. Every log fact is an exponent fact read backwards.', es: 'Un logaritmo responde una pregunta: ¿qué potencia necesito? log_2(8) pregunta "¿2 elevado a qué da 8?" La respuesta es 3, porque 2^3 = 8. Cada dato de logaritmos es un dato de exponentes leído al revés.' },
      rules: ['log_b(M) = k', 'b^k = M', 'log_2(8) = 3', 'ln(x) = log_e(x)', 'log(x) = log_10(x)'],
      ruleWords: {
        en: ['Log form: the log of M with base b is the exponent k.', 'Exponential form: the same fact as a power. Switching between these two forms solves most log equations.', 'Example: 2^3 = 8, so log base 2 of 8 is 3.', 'ln is the natural log: base e, about 2.718.', '"log" with no base written means base 10.'],
        es: ['Forma logarítmica: el logaritmo de M en base b es el exponente k.', 'Forma exponencial: el mismo dato como potencia. Pasar de una forma a la otra resuelve la mayoría de las ecuaciones con logaritmos.', 'Ejemplo: 2^3 = 8, así que el logaritmo en base 2 de 8 es 3.', 'ln es el logaritmo natural: base e, más o menos 2.718.', '"log" sin base escrita significa base 10.']
      },
      quiz: [
        Q('What is log_2(32)?', '¿Cuánto es log_2(32)?', '5', '2^5 = 32, so the power you need is 5.', '2^5 = 32, así que la potencia que necesitas es 5.'),
        Q('What is log(1000)?', '¿Cuánto es log(1000)?', '3', 'No base means base 10, and 10^3 = 1000.', 'Sin base significa base 10, y 10^3 = 1000.'),
        Q('What is log_3(1/9)?', '¿Cuánto es log_3(1/9)?', '-2', '3^(-2) = 1/9. A log can be negative; its input cannot.', '3^(-2) = 1/9. Un logaritmo puede ser negativo; lo de adentro no.'),
        Q('What is ln(e^4)?', '¿Cuánto es ln(e^4)?', '4', 'ln and e^ undo each other, so ln(e^4) = 4.', 'ln y e^ se deshacen entre sí, así que ln(e^4) = 4.'),
        Q('Rewrite log_5(x) = 2 without a log. What is x?', 'Reescribe log_5(x) = 2 sin logaritmo. ¿Cuánto es x?', '25', 'Exponential form: x = 5^2 = 25.', 'Forma exponencial: x = 5^2 = 25.'),
        Q('What is log_7(1)?', '¿Cuánto es log_7(1)?', '0', 'Any base to the power 0 is 1, so the log of 1 is always 0.', 'Cualquier base elevada a 0 da 1, así que el logaritmo de 1 siempre es 0.'),
        Q('2^k = 50. Write k as a log, then find it to 3 decimal places.', '2^k = 50. Escribe k como logaritmo y hállalo con 3 decimales.', '5.644', 'k = log_2(50) = ln 50/ln 2 ≈ 5.644.', 'k = log_2(50) = ln 50/ln 2 ≈ 5.644.', 3)
      ]
    },
    logrules: {
      name: { en: 'Log rules', es: 'Reglas de logaritmos' },
      intro: { en: 'Three rules let you combine logs or take them apart. They come from the exponent rules. There is no rule for the log of a sum.', es: 'Tres reglas te permiten combinar logaritmos o separarlos. Vienen de las reglas de exponentes. No hay regla para el logaritmo de una suma.' },
      rules: ['log_b(MN) = log_b(M) + log_b(N)', 'log_b(M/N) = log_b(M) - log_b(N)', 'log_b(M^p) = p log_b(M)', 'log_b(b) = 1', 'log_b(1) = 0'],
      ruleWords: {
        en: ['Product rule: the log of a product is a sum of logs.', 'Quotient rule: the log of a quotient is a difference of logs. The top goes first.', 'Power rule: an exponent inside comes down in front.', 'The log of its own base is 1.', 'The log of 1 is 0.'],
        es: ['Regla del producto: el logaritmo de un producto es una suma de logaritmos.', 'Regla del cociente: el logaritmo de un cociente es una resta de logaritmos. Lo de arriba va primero.', 'Regla de la potencia: un exponente de adentro baja al frente.', 'El logaritmo de su propia base es 1.', 'El logaritmo de 1 es 0.']
      },
      quiz: [
        Q('log_2(4) + log_2(8) = log_2(?). What goes in place of the ?', 'log_2(4) + log_2(8) = log_2(?). ¿Qué va en lugar del ?', '32', 'Product rule: 4 · 8 = 32.', 'Regla del producto: 4 · 8 = 32.'),
        Q('log(500) - log(5) = ?', 'log(500) - log(5) = ?', '2', 'Quotient rule: log(500/5) = log(100) = 2.', 'Regla del cociente: log(500/5) = log(100) = 2.'),
        Q('3 log_2(4) = log_2(?). What goes in place of the ?', '3 log_2(4) = log_2(?). ¿Qué va en lugar del ?', '64', 'Power rule: 3 log_2(4) = log_2(4^3) = log_2(64).', 'Regla de la potencia: 3 log_2(4) = log_2(4^3) = log_2(64).'),
        Q('log_3(x) + log_3(x - 8) = log_3(?). Type what goes inside.', 'log_3(x) + log_3(x - 8) = log_3(?). Escribe lo que va adentro.', 'x(x - 8)', 'Product rule: the insides multiply, x(x - 8).', 'Regla del producto: lo de adentro se multiplica, x(x - 8).'),
        Q('Is log(x + 3) equal to log(x) + log(3)? Type yes or no.', '¿log(x + 3) es igual a log(x) + log(3)? Escribe sí o no.', 'no', 'No. log(x) + log(3) = log(3x). There is no rule for the log of a sum (Mistake Museum: The Great Log Split).', 'No. log(x) + log(3) = log(3x). No hay regla para el logaritmo de una suma (Museo de Errores: La Gran Separación del Logaritmo).'),
        Q('log_5(5^7) = ?', 'log_5(5^7) = ?', '7', 'Power rule, then log_5(5) = 1: 7 · 1 = 7.', 'Regla de la potencia y luego log_5(5) = 1: 7 · 1 = 7.')
      ]
    },
    domain: {
      name: { en: 'Where a log exists', es: 'Dónde existe un logaritmo' },
      intro: { en: 'You can only take the log of a positive number. No power of a positive base is ever 0 or negative, so log(0) and log(-5) do not exist. This is why every log answer needs a condition check.', es: 'Solo se puede sacar el logaritmo de un número positivo. Ninguna potencia de una base positiva da 0 o un número negativo, así que log(0) y log(-5) no existen. Por eso cada respuesta con logaritmos necesita una comprobación de condiciones.' },
      rules: ['log(x - 3)', 'x - 3 > 0', 'x > 3'],
      ruleWords: {
        en: ['To find where this log exists, look at what is inside it.', 'The inside must be positive. Not zero, not negative.', 'So x must be bigger than 3. Any answer of 3 or less is an impostor.'],
        es: ['Para saber dónde existe este logaritmo, mira lo que tiene adentro.', 'Lo de adentro debe ser positivo. Ni cero ni negativo.', 'Así que x debe ser mayor que 3. Toda respuesta de 3 o menos es un impostor.']
      },
      quiz: [
        Q('log(x - 3) exists when x is bigger than what number?', 'log(x - 3) existe cuando x es mayor que ¿qué número?', '3', 'x - 3 > 0 means x > 3.', 'x - 3 > 0 significa x > 3.'),
        Q('ln(x + 5) exists when x is bigger than what number?', 'ln(x + 5) existe cuando x es mayor que ¿qué número?', '-5', 'x + 5 > 0 means x > -5. Negative x can be fine; a negative inside is not.', 'x + 5 > 0 significa x > -5. Una x negativa puede estar bien; lo de adentro negativo no.'),
        Q('Is x = -1 allowed in log_3(x) + log_3(x - 8)? Type yes or no.', '¿Se permite x = -1 en log_3(x) + log_3(x - 8)? Escribe sí o no.', 'no', 'log_3(-1) does not exist, so x = -1 is thrown out.', 'log_3(-1) no existe, así que x = -1 se descarta.'),
        Q('Is x = -2 allowed in log(x + 10)? Type yes or no.', '¿Se permite x = -2 en log(x + 10)? Escribe sí o no.', 'yes', 'x + 10 = 8, which is positive. What matters is the inside, not the sign of x.', 'x + 10 = 8, que es positivo. Lo que importa es lo de adentro, no el signo de x.'),
        Q('log(2x - 6) exists when x is bigger than what number?', 'log(2x - 6) existe cuando x es mayor que ¿qué número?', '3', '2x - 6 > 0 means 2x > 6, so x > 3.', '2x - 6 > 0 significa 2x > 6, así que x > 3.'),
        Q('Can log_2(x) equal -3? If yes, type x. If no, type no.', '¿Puede log_2(x) ser -3? Si sí, escribe x. Si no, escribe no.', '1/8', 'Yes: x = 2^(-3) = 1/8. The log can be negative; only the inside must be positive.', 'Sí: x = 2^(-3) = 1/8. El logaritmo puede ser negativo; solo lo de adentro debe ser positivo.')
      ]
    },
    calculator: {
      name: { en: 'Logs on your calculator', es: 'Logaritmos en tu calculadora' },
      intro: { en: 'A scientific calculator has two log keys: LOG (base 10) and LN (base e). For any other base, divide. Type the whole expression with parentheses, and round only at the end.', es: 'Una calculadora científica tiene dos teclas de logaritmo: LOG (base 10) y LN (base e). Para cualquier otra base, divide. Escribe toda la expresión con paréntesis y redondea solo al final.' },
      rules: ['log_b(M) = ln(M)/ln(b)', 'log_3(20) = ln(20)/ln(3)', 'ln(20)/ln(3) ≠ ln(20/3)'],
      ruleWords: {
        en: ['Change of base: any log is ln of the inside divided by ln of the base. (LOG over LOG works too.)', 'Example: ln 20 ÷ ln 3 ≈ 2.727.', 'Careful: dividing two lns is not the ln of a division. Press LN 20, close the parenthesis, then divide.'],
        es: ['Cambio de base: cualquier logaritmo es ln de lo de adentro entre ln de la base. (LOG entre LOG también sirve.)', 'Ejemplo: ln 20 ÷ ln 3 ≈ 2.727.', 'Cuidado: dividir dos ln no es el ln de una división. Presiona LN 20, cierra el paréntesis y luego divide.']
      },
      quiz: [
        Q('Find log_3(20) to 3 decimal places.', 'Halla log_3(20) con 3 decimales.', '2.727', 'ln 20 ÷ ln 3 = 2.9957... ÷ 1.0986... ≈ 2.727.', 'ln 20 ÷ ln 3 = 2.9957... ÷ 1.0986... ≈ 2.727.', 3),
        Q('Find log_2(10) to 3 decimal places.', 'Halla log_2(10) con 3 decimales.', '3.322', 'ln 10 ÷ ln 2 ≈ 3.322. Check: 2^3.322 is about 10.', 'ln 10 ÷ ln 2 ≈ 3.322. Comprobación: 2^3.322 es más o menos 10.', 3),
        Q('Find ln(20/3) to 3 decimal places. Is it the same as ln 20/ln 3?', 'Halla ln(20/3) con 3 decimales. ¿Es igual que ln 20/ln 3?', '1.897', 'ln(20/3) ≈ 1.897, but ln 20/ln 3 ≈ 2.727. They are different numbers.', 'ln(20/3) ≈ 1.897, pero ln 20/ln 3 ≈ 2.727. Son números diferentes.', 3),
        Q('Find e^1.5 to 3 decimal places. (Often SHIFT then LN.)', 'Halla e^1.5 con 3 decimales. (Muchas veces SHIFT y luego LN.)', '4.482', 'e^1.5 ≈ 4.482. The e^x key is usually above LN, because it undoes ln.', 'e^1.5 ≈ 4.482. La tecla e^x suele estar encima de LN, porque deshace ln.', 3),
        Q('Find 10^0.5 to 3 decimal places.', 'Halla 10^0.5 con 3 decimales.', '3.162', '10^0.5 is the square root of 10, about 3.162. The 10^x key is usually above LOG.', '10^0.5 es la raíz cuadrada de 10, más o menos 3.162. La tecla 10^x suele estar encima de LOG.', 3)
      ]
    },
    exponents: {
      name: { en: 'Exponent rules', es: 'Reglas de exponentes' },
      intro: { en: 'Logs and exponents undo each other, so exponent rules come up everywhere in this unit.', es: 'Los logaritmos y los exponentes se deshacen entre sí, así que las reglas de exponentes aparecen en toda esta unidad.' },
      rules: ['b^m * b^n = b^(m + n)', 'b^m / b^n = b^(m - n)', '(b^m)^n = b^(m*n)', 'b^0 = 1', 'b^(-n) = 1/b^n'],
      ruleWords: {
        en: ['Same base, multiply: add the exponents.', 'Same base, divide: subtract the exponents.', 'Power of a power: multiply the exponents.', 'Anything (except 0) to the 0 power is 1.', 'A negative exponent means "one over".'],
        es: ['Misma base, multiplicar: suma los exponentes.', 'Misma base, dividir: resta los exponentes.', 'Potencia de una potencia: multiplica los exponentes.', 'Cualquier número (excepto 0) a la 0 es 1.', 'Un exponente negativo significa "uno sobre".']
      },
      quiz: [
        Q('(2^3)^x = 2^(?·x). What goes in place of the ?', '(2^3)^x = 2^(?·x). ¿Qué va en lugar del ?', '3', 'Power of a power: multiply the exponents, 3 · x.', 'Potencia de una potencia: multiplica los exponentes, 3 · x.'),
        Q('Write 8 as a power of 2. What is the exponent?', 'Escribe 8 como potencia de 2. ¿Cuál es el exponente?', '3', '2 · 2 · 2 = 8, so 8 = 2^3.', '2 · 2 · 2 = 8, así que 8 = 2^3.'),
        Q('Write 81 as a power of 3. What is the exponent?', 'Escribe 81 como potencia de 3. ¿Cuál es el exponente?', '4', '3 · 3 · 3 · 3 = 81, so 81 = 3^4.', '3 · 3 · 3 · 3 = 81, así que 81 = 3^4.'),
        Q('2^5 · 2^3 = 2^?', '2^5 · 2^3 = 2^?', '8', 'Same base, multiply: add the exponents, 5 + 3.', 'Misma base, multiplicar: suma los exponentes, 5 + 3.'),
        Q('What is 5^(-2) as a number?', '¿Cuánto es 5^(-2) como número?', '1/25', 'A negative exponent means one over: 1/5^2 = 1/25.', 'Un exponente negativo significa uno sobre: 1/5^2 = 1/25.'),
        Q('4^x = 2^(?·x). What goes in place of the ?', '4^x = 2^(?·x). ¿Qué va en lugar del ?', '2', '4 = 2^2, so 4^x = (2^2)^x = 2^(2x).', '4 = 2^2, así que 4^x = (2^2)^x = 2^(2x).')
      ]
    },
    quadratic: {
      name: { en: 'Solving quadratics', es: 'Resolver cuadráticas' },
      intro: { en: 'Combining logs or substituting often turns a problem into a quadratic.', es: 'Combinar logaritmos o sustituir muchas veces convierte el problema en una cuadrática.' },
      rules: ['x^2 + bx + c = 0', '(x - r)(x - s) = 0', 'x = (-b ± sqrt(b^2 - 4ac))/(2a)'],
      ruleWords: {
        en: ['Get 0 on one side first.', 'Factor: find two numbers that multiply to c and add to b. Then set each factor to 0.', 'If it will not factor, use the quadratic formula.'],
        es: ['Primero deja 0 en un lado.', 'Factoriza: busca dos números que multiplicados den c y sumados den b. Luego iguala cada factor a 0.', 'Si no se factoriza, usa la fórmula cuadrática.']
      },
      quiz: [
        Q('x^2 - 8x - 9 = 0 has one solution x = 9. What is the other?', 'x^2 - 8x - 9 = 0 tiene una solución x = 9. ¿Cuál es la otra?', '-1', '(x - 9)(x + 1) = 0, so x = -1. Check: 9 · (-1) = -9 and 9 + (-1) = 8.', '(x - 9)(x + 1) = 0, así que x = -1. Comprobación: 9 · (-1) = -9 y 9 + (-1) = 8.'),
        Q('Two numbers multiply to 12 and add to 7. What is the larger one?', 'Dos números multiplicados dan 12 y sumados dan 7. ¿Cuál es el mayor?', '4', '3 · 4 = 12 and 3 + 4 = 7.', '3 · 4 = 12 y 3 + 4 = 7.'),
        Q('Solve x^2 = 49. Type the positive answer.', 'Resuelve x^2 = 49. Escribe la respuesta positiva.', '7', 'x = 7 or x = -7. Do not forget the negative one.', 'x = 7 o x = -7. No olvides la negativa.'),
        Q('x^2 - 5x + 6 = 0 factors as (x - 2)(x - ?). What goes in place of the ?', 'x^2 - 5x + 6 = 0 se factoriza como (x - 2)(x - ?). ¿Qué va en lugar del ?', '3', '2 · 3 = 6 and 2 + 3 = 5.', '2 · 3 = 6 y 2 + 3 = 5.'),
        Q('For x^2 + x - 100 = 0, find b^2 - 4ac.', 'Para x^2 + x - 100 = 0, halla b^2 - 4ac.', '401', 'a = 1, b = 1, c = -100: 1 - 4(1)(-100) = 401. It is not a perfect square, so use the formula.', 'a = 1, b = 1, c = -100: 1 - 4(1)(-100) = 401. No es un cuadrado perfecto, así que usa la fórmula.')
      ]
    },
    substitution: {
      name: { en: 'Substitution (let u = ...)', es: 'Sustitución (sea u = ...)' },
      intro: { en: 'When the same chunk shows up twice, give it a nickname. It makes a scary equation look familiar.', es: 'Cuando el mismo pedazo aparece dos veces, ponle un apodo. Hace que una ecuación que asusta se vea familiar.' },
      rules: ['e^(2x) = (e^x)^2', 'u = e^x', 'u^2 - 5u - 24 = 0'],
      ruleWords: {
        en: ['Spot the repeated chunk. Here, e^(2x) is just (e^x) squared.', 'Give the chunk a nickname, u.', 'Now it is a regular quadratic. Solve for u, then switch back: e^x = u.'],
        es: ['Encuentra el pedazo repetido. Aquí, e^(2x) es (e^x) al cuadrado.', 'Ponle un apodo al pedazo: u.', 'Ahora es una cuadrática normal. Resuelve para u y luego regresa: e^x = u.']
      },
      quiz: [
        Q('If u = e^x, what is e^(2x) in terms of u?', 'Si u = e^x, ¿qué es e^(2x) en términos de u?', 'u^2', 'e^(2x) = (e^x)^2 = u^2.', 'e^(2x) = (e^x)^2 = u^2.'),
        Q('If u = 2^x, what is 4^x in terms of u?', 'Si u = 2^x, ¿qué es 4^x en términos de u?', 'u^2', '4^x = (2^2)^x = (2^x)^2 = u^2.', '4^x = (2^2)^x = (2^x)^2 = u^2.'),
        Q('u = e^x and u = 5. What is x? Give the exact answer.', 'u = e^x y u = 5. ¿Cuánto es x? Da la respuesta exacta.', 'ln(5)', 'e^x = 5, so x = ln 5.', 'e^x = 5, así que x = ln 5.'),
        Q('u = e^x and u = -3. Is there a solution? Type yes or no.', 'u = e^x y u = -3. ¿Hay solución? Escribe sí o no.', 'no', 'e^x is always positive, so e^x = -3 has no solution (Mistake Museum: The Impostor Answer).', 'e^x siempre es positivo, así que e^x = -3 no tiene solución (Museo de Errores: La Respuesta Impostora).'),
        Q('Solve u^2 - 5u - 24 = 0. Type the positive u.', 'Resuelve u^2 - 5u - 24 = 0. Escribe la u positiva.', '8', '(u - 8)(u + 3) = 0, so u = 8 or u = -3.', '(u - 8)(u + 3) = 0, así que u = 8 o u = -3.')
      ]
    }
  };

  // Is the student's quick-check answer right? Accepts "x = 5", "5", "5.0", "u^2", "sí", "si".
  function checkQuiz(q, text) {
    var t = String(text || '').trim().toLowerCase().replace(/^[a-z]\s*=\s*/, '').replace(/\s*\.$/, '');
    if (!t) return null;
    if (/^(yes|no)$/.test(q.answer)) {
      if (/^(yes|y|s[ií]|si)$/.test(t)) return q.answer === 'yes';
      if (/^(no|n)$/.test(t)) return q.answer === 'no';
      return false;
    }
    var E = root.ODM.engine;
    try {
      var a = E.parseExpression(q.answer.replace(/·/g, '*')), b = E.parseExpression(t.replace(/·/g, '*').replace(/²/g, '^2'));
      var pts = [1.37, 2.11, 3.7];
      return pts.every(function (p) {
        var env = { x: p, u: p * 1.1, w: p * 1.1 }, A = E.evaluate(a, env), B = E.evaluate(b, env);
        if (!isFinite(A) || !isFinite(B)) return false;
        return q.places != null ? Math.abs(A - B) <= 0.5 * Math.pow(10, -q.places) + 1e-12 : Math.abs(A - B) <= 1e-9 * Math.max(1, Math.abs(A));
      });
    } catch (e) { return false; }
  }

  var UI = {
    en: {
      keysShow: 'Show math keys', keysHide: 'Hide math keys',
      levelTitle: 'Level', level_easy: 'Easy', level_medium: 'Medium', level_exam: 'Exam',
      levelHelp_easy: 'One step at a time, small numbers.', levelHelp_medium: 'Like your homework.', levelHelp_exam: 'Harder forms, like the exam review.',
      levelNote: 'The level changes the six equation types. The local stories stay the same.',
      pathTitle: 'Your practice path', reviewNext: 'Review next',
      why_shown: 'Last time you opened the full solution for this type. Try one more on your own.',
      why_hint: 'Last time you used a hint for this type. One more will make it stick.',
      why_new: 'You have not tried this type yet.',
      why_more: 'This type is not solid yet: three in a row on your own makes it solid.',
      why_mixed: 'Every type is solid. Mix them up, the way a test does.',
      mixedBtn: 'Mixed review: 6 problems', mixedHelp: 'Four equation types and two stories, with the names hidden, like a test.', mixedAgain: 'Another mixed review',
      unitNow: 'Covers now: Unit 7, exponential and logarithmic equations (OpenStax 4.1, 4.6, 4.7).', unitMore: 'Other MATH&141 units are not here yet.',
      newToLogs: 'New to logs? Start with "What is a log?"',
      keepGoingSet: 'Keep going with my mixed review',
      onOwn: 'on your own', withHint: 'with a hint', withSolution: 'with the solution', solid: 'Solid',
      setTitle: 'Mixed review', problemWord: 'problem', setHidden: 'The type is hidden. Deciding which method to use is part of the practice.',
      thisWas: 'This was:', setNext: 'Next problem', setDone: 'See how the set went', setSummary: 'How your mixed review went',
      outcome_own: 'On your own', outcome_hint: 'With a hint', outcome_shown: 'Used the full solution', outcome_open: 'Not finished',
      editLine: 'Edit line', deleteLine: 'Delete line', lineDeleted: 'Deleted line', saveLine: 'Save', cancel: 'Cancel', undoLine: 'Undo last line',
      refresherLink: 'Need a refresher?',
      exhibitWord: 'Exhibit', museumCount: 'Four exhibits for this unit. More open with each new unit.',
      anotherQuestion: 'Another question', answerWas: 'The answer is',
      badKeyTitle: 'This answer key link is not complete', badSheetTitle: 'This worksheet link is not complete',
      badLink: 'Part of the link is missing or was changed, so the problems cannot be rebuilt. Scan the QR code again, or ask for a new worksheet.',
      graphTitle: 'See it on a graph', pictureTitle: 'See the picture', graphDone: 'What it looks like',
      roundRule: 'Give the exact answer, or round to 3 decimal places.',
      needWhy: 'You have the right answer. Now show how you got there: add one line of work and check it.', skipWhy: 'Skip to the solution card', rightAnswer: 'Right answer.',
      stepOf: 'This is the usual next step after your last correct line.', stepFirst: 'This is the usual first step.', stepOwn: 'Your lines are correct, but they take a different route. This is the first step of the usual one.',
      playSteps: 'Play the steps', pause: 'Pause', prev: 'Back', next: 'Next', showAll: 'Show all steps', stepWord: 'Step', ofWord: 'of', changed: 'The highlighted part is what changed.',
      noSteps: 'This site found the answer by searching, so it has no worked steps for this one. Use the method and the graph.',
      orWord: 'or', clear: 'Clear', keysLabel: 'Math keys', backspace: 'Backspace', bothLabel: 'Both',
      nextGeneric: 'Use the method above on the original equation, one line at a time.',
      keepGoing: 'Keep going with my problem',
      unsupported: 'That uses something this site does not cover yet, such as sin, cos or absolute value. It works with exponents, logs, roots and ordinary algebra.',
      manyLetters: 'Use one unknown letter, and put in numbers for the others.',
      identity: 'Both sides are always equal, so every value that makes sense in the equation is a solution. There is nothing to solve.',
      reportLink: 'Something looks wrong? Tell us.', reportTitle: 'Report a problem',
      reportIntro: 'If the site marked good work wrong, or a word or step looks off, add a sentence below. Then copy it and send it to your instructor. Nothing is sent automatically.',
      reportCopy: 'Copy the report', reportCopied: 'Copied. Now paste it in a message to your instructor.', reportManual: 'Select the text above and copy it.',
      reportWhat: 'What looked wrong?', reportProblem: 'Problem', reportLines: 'My lines', reportNone: 'No problem open', reportLang: 'Language',
      reportGithub: 'Have a GitHub account? Post it publicly on GitHub',
      tagline: 'Free help with exponential and log equations that teaches you how, not just the answer.',
      promises: ['Free forever', 'Practice as much as you want', 'No sign-up', 'Works offline'],
      ownTitle: 'Type your own problem',
      ownHelp: 'An exponential or log equation from your homework or notes. Type ^ for a power, like 3^(2x - 1) = 27.',
      ownGo: 'Help me with this',
      practiceTitle: 'Practice',
      practiceHelp: 'A new problem every time, in the style of your exam reviews. Pick a level, then a type.',
      storiesTitle: 'Local stories',
      solved: 'solved',
      navPractice: 'Practice', navMuseum: 'Mistake Museum', navRefresh: 'Refreshers', navSettings: 'Settings',
      back: 'Back', home: 'Home',
      readAloud: 'Read aloud', spanish: 'Español', english: 'English',
      readBook: 'Read this in your free textbook:', bookEn: 'OpenStax (English)', bookEs: 'OpenStax (Español)',
      ladderTitle: 'Stuck? Climb the hint ladder', rung1: 'A nudge', rung2: 'The method', rung3: 'The next step', rung4: 'The full solution',
      rung4Locked: 'Opens after one correct line, two different tries, or two hints.',
      workTitle: 'Your work', workHelp: 'Write one line at a time, then check it. The tool finds the first line that goes wrong.',
      checkBtn: 'Check this line', placeholder: 'Type your next line, like 2x + 1 = 7',
      appPlaceholder: 'Type a formula, a step or a number',
      preview: 'Reads as:', cantRead: "Can't read this yet",
      seeExhibit: 'Visit the exhibit:', needRefresher: 'Want a 2-minute refresher?',
      solutionTitle: 'Solution card', youDidIt: 'You did the thinking. Nice work!',
      shownSolution: 'Here is the full solution. Read the "why" on each step, then try a fresh one on your own.',
      exact: 'Exact answer', approx: 'Rounded', conditionTitle: 'Condition check',
      fresh: 'Fresh practice problem', print: 'Print a worksheet', another: 'Pick another type',
      step: 'Step', why: 'Why',
      museumTitle: 'The Mistake Museum',
      museumIntro: 'Every exhibit here is a mistake real students make, for a good reason. Learn why it feels right, and you will spot it next time.',
      wrongLabel: 'The mistake', rightLabel: 'The fix', feelsLabel: 'Why it feels right', tryLabel: 'Try it with numbers', catchLabel: 'How to catch it',
      moreExhibits: 'Coming with the next units:',
      refreshTitle: 'Two-minute refreshers', refreshIntro: 'Quick reminders of the algebra underneath. No shame: everyone needs these sometimes.',
      quickCheck: 'Quick check', checkAnswer: 'Check', correct: 'Correct!', notQuite: 'Not quite. Read the rules once more and try again.',
      backToProblem: 'Back to my problem',
      settingsTitle: 'Settings', textSize: 'Text size', normal: 'Normal', large: 'Large', larger: 'Larger',
      fontLabel: 'Font', fontDefault: 'Default', fontLexend: 'Lexend (easier reading)',
      theme: 'Theme', light: 'Light', dark: 'Dark', auto: 'Match my device',
      language: 'Language', langBoth: 'Both languages',
      symbolsWords: 'Show each equation in words under the symbols',
      privacyTitle: 'Your privacy', privacy: 'Nothing you type leaves this device. There is no account, no tracking and no ads. Your progress is saved only in this browser.',
      resetProgress: 'Clear my saved progress',
      videoTitle: 'Watch it worked out', videoPlay: 'Play the video', videoMinutes: 'min', videoNote: 'The video loads only when you tap Play, to save data.', videoOffline: 'You are offline, so the video cannot play. The transcript below works without internet.', videoFailed: 'The video did not load. Try again later, or read the transcript below.', videoTranscript: 'Transcript',
      updateReady: 'A new version of Open Door Math is ready. Your work is saved.', updateBtn: 'Refresh', updateLater: 'Later',
      offlineReady: 'Ready to work offline.', installHint: 'Tip: use your browser menu to "Add to Home Screen" and it opens like an app.',
      worksheetTitle: 'Practice worksheet', worksheetKey: 'Answer key', worksheetScan: 'Scan for the answer key',
      worksheetName: 'Name', printNow: 'Print',
      notSupported: "This site has no worked steps for this kind of equation yet, but Check my work still works: it found the solutions by testing numbers.",
      noSolution: 'I could not find a real solution. There may be none. Check my work can still read your lines.',
      parseError: "I couldn't read that. Check the parentheses, or use the keys below.",
      notEquation: 'Type an equation with x and an = sign, like log_2(x) = 5.',
      credits: 'Made for MATH&141 students. Free forever. Textbook links go to OpenStax Precalculus 2e and Precálculo 2ed (CC BY-NC-SA 4.0).',
      spanishNote: 'Spanish translation not yet reviewed.'
    },
    es: {
      keysShow: 'Mostrar teclas de matemáticas', keysHide: 'Ocultar teclas de matemáticas',
      levelTitle: 'Nivel', level_easy: 'Fácil', level_medium: 'Medio', level_exam: 'Examen',
      levelHelp_easy: 'Un paso a la vez, números pequeños.', levelHelp_medium: 'Como tu tarea.', levelHelp_exam: 'Formas más difíciles, como el repaso del examen.',
      levelNote: 'El nivel cambia los seis tipos de ecuaciones. Las historias locales no cambian.',
      pathTitle: 'Tu camino de práctica', reviewNext: 'Repasa ahora',
      why_shown: 'La última vez abriste la solución completa de este tipo. Intenta uno más por tu cuenta.',
      why_hint: 'La última vez usaste una pista en este tipo. Uno más te ayudará a fijarlo.',
      why_new: 'Todavía no has probado este tipo.',
      why_more: 'Este tipo todavía no está firme: tres seguidos por tu cuenta lo dejan firme.',
      why_mixed: 'Todos los tipos están firmes. Mézclalos, como en un examen.',
      mixedBtn: 'Repaso mixto: 6 problemas', mixedHelp: 'Cuatro tipos de ecuaciones y dos historias, con los nombres ocultos, como en un examen.', mixedAgain: 'Otro repaso mixto',
      unitNow: 'Cubre ahora: Unidad 7, ecuaciones exponenciales y logarítmicas (OpenStax 4.1, 4.6, 4.7).', unitMore: 'Las otras unidades de MATH&141 todavía no están aquí.',
      newToLogs: '¿Nuevo con los logaritmos? Empieza con "¿Qué es un logaritmo?"',
      keepGoingSet: 'Seguir con mi repaso mixto',
      onOwn: 'por tu cuenta', withHint: 'con una pista', withSolution: 'con la solución', solid: 'Firme',
      setTitle: 'Repaso mixto', problemWord: 'problema', setHidden: 'El tipo está oculto. Decidir qué método usar es parte de la práctica.',
      thisWas: 'Este era:', setNext: 'Siguiente problema', setDone: 'Ver cómo te fue', setSummary: 'Cómo te fue en el repaso mixto',
      outcome_own: 'Por tu cuenta', outcome_hint: 'Con una pista', outcome_shown: 'Usaste la solución completa', outcome_open: 'Sin terminar',
      editLine: 'Editar la línea', deleteLine: 'Borrar la línea', lineDeleted: 'Se borró la línea', saveLine: 'Guardar', cancel: 'Cancelar', undoLine: 'Deshacer la última línea',
      refresherLink: '¿Necesitas un repaso?',
      exhibitWord: 'Exhibición', museumCount: 'Cuatro exhibiciones para esta unidad. Se abren más con cada unidad nueva.',
      anotherQuestion: 'Otra pregunta', answerWas: 'La respuesta es',
      badKeyTitle: 'Este enlace de respuestas no está completo', badSheetTitle: 'Este enlace de la hoja no está completo',
      badLink: 'Falta parte del enlace o se cambió, así que no se pueden volver a crear los problemas. Escanea el código QR otra vez o pide una hoja nueva.',
      graphTitle: 'Míralo en una gráfica', pictureTitle: 'Mira el dibujo', graphDone: 'Cómo se ve',
      roundRule: 'Da la respuesta exacta o redondea a 3 decimales.',
      needWhy: 'Tienes la respuesta correcta. Ahora muestra cómo llegaste: agrega una línea de trabajo y compruébala.', skipWhy: 'Ir directo a la tarjeta de solución', rightAnswer: 'Respuesta correcta.',
      stepOf: 'Este es el siguiente paso usual después de tu última línea correcta.', stepFirst: 'Este es el primer paso usual.', stepOwn: 'Tus líneas son correctas, pero siguen otro camino. Este es el primer paso del camino usual.',
      playSteps: 'Reproducir los pasos', pause: 'Pausa', prev: 'Atrás', next: 'Siguiente', showAll: 'Mostrar todos los pasos', stepWord: 'Paso', ofWord: 'de', changed: 'La parte resaltada es lo que cambió.',
      noSteps: 'Este sitio encontró la respuesta buscando, así que no tiene pasos resueltos para este problema. Usa el método y la gráfica.',
      orWord: 'o', clear: 'Borrar', keysLabel: 'Teclas de matemáticas', backspace: 'Borrar un carácter', bothLabel: 'Ambos',
      nextGeneric: 'Usa el método de arriba en la ecuación original, una línea a la vez.',
      keepGoing: 'Seguir con mi problema',
      unsupported: 'Eso usa algo que este sitio todavía no cubre, como sen, cos o valor absoluto. Funciona con exponentes, logaritmos, raíces y álgebra común.',
      manyLetters: 'Usa una sola letra desconocida y pon números en lugar de las demás.',
      identity: 'Los dos lados siempre son iguales, así que todo valor permitido en la ecuación es solución. No hay nada que resolver.',
      reportLink: '¿Algo se ve mal? Avísanos.', reportTitle: 'Reportar un problema',
      reportIntro: 'Si el sitio marcó mal un trabajo correcto, o si una palabra o un paso se ve raro, agrega una oración abajo. Luego cópialo y envíalo a tu profesor o profesora. Nada se envía automáticamente.',
      reportCopy: 'Copiar el reporte', reportCopied: 'Copiado. Ahora pégalo en un mensaje para tu profesor o profesora.', reportManual: 'Selecciona el texto de arriba y cópialo.',
      reportWhat: '¿Qué se veía mal?', reportProblem: 'Problema', reportLines: 'Mis líneas', reportNone: 'Ningún problema abierto', reportLang: 'Idioma',
      reportGithub: '¿Tienes cuenta de GitHub? Publícalo en GitHub (es público)',
      tagline: 'Ayuda gratis con ecuaciones exponenciales y logarítmicas que te enseña cómo, no solo la respuesta.',
      promises: ['Gratis para siempre', 'Practica todo lo que quieras', 'Sin registrarte', 'Funciona sin internet'],
      ownTitle: 'Escribe tu propio problema',
      ownHelp: 'Una ecuación exponencial o logarítmica de tu tarea o tus notas. Escribe ^ para una potencia, como 3^(2x - 1) = 27.',
      ownGo: 'Ayúdame con esto',
      practiceTitle: 'Práctica',
      practiceHelp: 'Un problema nuevo cada vez, al estilo de tus repasos de examen. Elige un nivel y luego un tipo.',
      storiesTitle: 'Historias locales',
      solved: 'resueltos',
      navPractice: 'Práctica', navMuseum: 'Museo de Errores', navRefresh: 'Repasos', navSettings: 'Ajustes',
      back: 'Atrás', home: 'Inicio',
      readAloud: 'Leer en voz alta', spanish: 'Español', english: 'English',
      readBook: 'Lee esto en tu libro gratis:', bookEn: 'OpenStax (English)', bookEs: 'OpenStax (Español)',
      ladderTitle: '¿Atorado? Sube la escalera de pistas', rung1: 'Un empujón', rung2: 'El método', rung3: 'El siguiente paso', rung4: 'La solución completa',
      rung4Locked: 'Se abre después de una línea correcta, dos intentos diferentes o dos pistas.',
      workTitle: 'Tu trabajo', workHelp: 'Escribe una línea a la vez y compruébala. La herramienta encuentra la primera línea que se equivoca.',
      checkBtn: 'Comprobar esta línea', placeholder: 'Escribe tu siguiente línea, como 2x + 1 = 7',
      appPlaceholder: 'Escribe una fórmula, un paso o un número',
      preview: 'Se lee:', cantRead: 'Todavía no se puede leer',
      seeExhibit: 'Visita la exhibición:', needRefresher: '¿Quieres un repaso de 2 minutos?',
      solutionTitle: 'Tarjeta de solución', youDidIt: 'Tú hiciste el razonamiento. ¡Buen trabajo!',
      shownSolution: 'Aquí está la solución completa. Lee el "por qué" de cada paso y luego intenta uno nuevo por tu cuenta.',
      exact: 'Respuesta exacta', approx: 'Redondeada', conditionTitle: 'Comprobación de condiciones',
      fresh: 'Problema nuevo de práctica', print: 'Imprimir una hoja', another: 'Elegir otro tipo',
      step: 'Paso', why: 'Por qué',
      museumTitle: 'El Museo de Errores',
      museumIntro: 'Cada exhibición es un error que cometen estudiantes reales, por una buena razón. Entiende por qué parece correcto y lo reconocerás la próxima vez.',
      wrongLabel: 'El error', rightLabel: 'La corrección', feelsLabel: 'Por qué parece correcto', tryLabel: 'Pruébalo con números', catchLabel: 'Cómo detectarlo',
      moreExhibits: 'Llegan con las próximas unidades:',
      refreshTitle: 'Repasos de dos minutos', refreshIntro: 'Recordatorios rápidos del álgebra que está debajo. Sin pena: todos los necesitamos a veces.',
      quickCheck: 'Revisión rápida', checkAnswer: 'Comprobar', correct: '¡Correcto!', notQuite: 'Todavía no. Lee las reglas otra vez e inténtalo de nuevo.',
      backToProblem: 'Volver a mi problema',
      settingsTitle: 'Ajustes', textSize: 'Tamaño del texto', normal: 'Normal', large: 'Grande', larger: 'Más grande',
      fontLabel: 'Letra', fontDefault: 'Predeterminada', fontLexend: 'Lexend (lectura más fácil)',
      theme: 'Tema', light: 'Claro', dark: 'Oscuro', auto: 'Igual que mi dispositivo',
      language: 'Idioma', langBoth: 'Los dos idiomas',
      symbolsWords: 'Mostrar cada ecuación en palabras debajo de los símbolos',
      privacyTitle: 'Tu privacidad', privacy: 'Nada de lo que escribes sale de este dispositivo. No hay cuenta, ni rastreo, ni anuncios. Tu progreso se guarda solo en este navegador.',
      resetProgress: 'Borrar mi progreso guardado',
      videoTitle: 'Míralo resuelto', videoPlay: 'Ver el video', videoMinutes: 'min', videoNote: 'El video se carga solo cuando tocas Ver, para ahorrar datos.', videoOffline: 'No tienes internet, así que el video no se puede ver. La transcripción de abajo funciona sin internet.', videoFailed: 'El video no se cargó. Intenta más tarde o lee la transcripción de abajo.', videoTranscript: 'Transcripción',
      updateReady: 'Hay una nueva versión de Open Door Math. Tu trabajo está guardado.', updateBtn: 'Actualizar', updateLater: 'Más tarde',
      offlineReady: 'Listo para funcionar sin internet.', installHint: 'Consejo: en el menú del navegador elige "Agregar a la pantalla de inicio" y se abre como una app.',
      worksheetTitle: 'Hoja de práctica', worksheetKey: 'Respuestas', worksheetScan: 'Escanea para ver las respuestas',
      worksheetName: 'Nombre', printNow: 'Imprimir',
      notSupported: 'Este sitio todavía no tiene pasos resueltos para este tipo de ecuación, pero Comprobar mi trabajo sigue funcionando: encontró las soluciones probando números.',
      noSolution: 'No pude encontrar una solución real. Puede que no exista. Todavía puedes escribir tus líneas.',
      parseError: 'No pude leer eso. Revisa los paréntesis o usa las teclas de abajo.',
      notEquation: 'Escribe una ecuación con x y un signo =, como log_2(x) = 5.',
      credits: 'Hecho para estudiantes de MATH&141. Gratis para siempre. Los enlaces del libro van a OpenStax Precalculus 2e y Precálculo 2ed (CC BY-NC-SA 4.0).',
      spanishNote: 'La traducción al español aún no ha sido revisada.'
    }
  };

  // One short video per equation type (review items 17-20). None exist yet, so nothing is shown.
  // To add one, fill in its entry, for example:
  //   t1: { src: 'videos/t1.mp4', minutes: 2, captions: { en: 'videos/t1.en.vtt', es: 'videos/t1.es.vtt' },
  //         transcript: { en: 'First get the power by itself...', es: 'Primero deja la potencia sola...' } }
  // A video needs both caption files and both transcripts, or it stays hidden.
  var VIDEOS = { t1: null, t2: null, t3: null, t4: null, t5: null, t6: null };
  function videoFor(type) {
    var v = VIDEOS[type];
    if (!v || !v.src || !v.captions || !v.captions.en || !v.captions.es || !v.transcript || !v.transcript.en || !v.transcript.es) return null;
    return v;
  }

  var api = { EXHIBITS: EXHIBITS, MORE_EXHIBITS: MORE_EXHIBITS, REFRESHERS: REFRESHERS, UI: UI, checkQuiz: checkQuiz, VIDEOS: VIDEOS, videoFor: videoFor };
  root.ODM = root.ODM || {};
  root.ODM.content = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
