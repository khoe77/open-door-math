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

  var REFRESHERS = {
    exponents: {
      name: { en: 'Exponent rules', es: 'Reglas de exponentes' },
      intro: { en: 'Logs and exponents undo each other, so exponent rules come up everywhere in this unit.', es: 'Los logaritmos y los exponentes se deshacen entre sí, así que las reglas de exponentes aparecen en toda esta unidad.' },
      rules: ['b^m * b^n = b^(m + n)', 'b^m / b^n = b^(m - n)', '(b^m)^n = b^(m*n)', 'b^0 = 1', 'b^(-n) = 1/b^n'],
      ruleWords: {
        en: ['Same base, multiply: add the exponents.', 'Same base, divide: subtract the exponents.', 'Power of a power: multiply the exponents.', 'Anything (except 0) to the 0 power is 1.', 'A negative exponent means "one over".'],
        es: ['Misma base, multiplicar: suma los exponentes.', 'Misma base, dividir: resta los exponentes.', 'Potencia de una potencia: multiplica los exponentes.', 'Cualquier número (excepto 0) a la 0 es 1.', 'Un exponente negativo significa "uno sobre".']
      },
      quiz: { q: { en: '(2^3)^x = 2^(?·x). What goes in place of the ?', es: '(2^3)^x = 2^(?·x). ¿Qué va en lugar del ?' }, answer: '3' }
    },
    quadratic: {
      name: { en: 'Solving quadratics', es: 'Resolver cuadráticas' },
      intro: { en: 'Combining logs or substituting often turns a problem into a quadratic.', es: 'Combinar logaritmos o sustituir muchas veces convierte el problema en una cuadrática.' },
      rules: ['x^2 + bx + c = 0', '(x - r)(x - s) = 0', 'x = (-b ± sqrt(b^2 - 4ac))/(2a)'],
      ruleWords: {
        en: ['Get 0 on one side first.', 'Factor: find two numbers that multiply to c and add to b. Then set each factor to 0.', 'If it will not factor, use the quadratic formula.'],
        es: ['Primero deja 0 en un lado.', 'Factoriza: busca dos números que multiplicados den c y sumados den b. Luego iguala cada factor a 0.', 'Si no se factoriza, usa la fórmula cuadrática.']
      },
      quiz: { q: { en: 'x^2 - 8x - 9 = 0 has one solution x = 9. What is the other?', es: 'x^2 - 8x - 9 = 0 tiene una solución x = 9. ¿Cuál es la otra?' }, answer: '-1' }
    },
    substitution: {
      name: { en: 'Substitution (let u = ...)', es: 'Sustitución (sea u = ...)' },
      intro: { en: 'When the same chunk shows up twice, give it a nickname. It makes a scary equation look familiar.', es: 'Cuando el mismo pedazo aparece dos veces, ponle un apodo. Hace que una ecuación que asusta se vea familiar.' },
      rules: ['e^(2x) = (e^x)^2', 'u = e^x', 'u^2 - 5u - 24 = 0'],
      ruleWords: {
        en: ['Spot the repeated chunk. Here, e^(2x) is just (e^x) squared.', 'Give the chunk a nickname, u.', 'Now it is a regular quadratic. Solve for u, then switch back: e^x = u.'],
        es: ['Encuentra el pedazo repetido. Aquí, e^(2x) es (e^x) al cuadrado.', 'Ponle un apodo al pedazo: u.', 'Ahora es una cuadrática normal. Resuelve para u y luego regresa: e^x = u.']
      },
      quiz: { q: { en: 'If u = e^x, what is e^(2x) in terms of u?', es: 'Si u = e^x, ¿qué es e^(2x) en términos de u?' }, answer: 'u^2' }
    }
  };

  var UI = {
    en: {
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
      tagline: 'Free precalculus help that teaches you how, not just the answer.',
      promises: ['Free forever', 'Unlimited problems', 'No sign-up', 'Works offline'],
      course: 'MATH&141 Precalculus I · Exponential and logarithmic equations (OpenStax 4.1, 4.6, 4.7)',
      ownTitle: 'Type your own problem',
      ownHelp: 'From your homework or notes. Use the keys below for powers and logs.',
      ownGo: 'Help me with this',
      practiceTitle: 'Or practice by type',
      practiceHelp: 'Fresh problems every time, in the style of your exam reviews.',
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
      offlineReady: 'Ready to work offline.', installHint: 'Tip: use your browser menu to "Add to Home Screen" and it opens like an app.',
      worksheetTitle: 'Practice worksheet', worksheetKey: 'Answer key', worksheetScan: 'Scan for the answer key',
      worksheetName: 'Name', printNow: 'Print',
      notSupported: "This doesn't match one of the six types yet, but Check my work still works: it found the solutions by testing numbers.",
      noSolution: 'I could not find a real solution. There may be none. Check my work can still read your lines.',
      parseError: "I couldn't read that. Check the parentheses, or use the keys below.",
      notEquation: 'Type an equation with x and an = sign, like log_2(x) = 5.',
      credits: 'Made for MATH&141 students. Free forever. Textbook links go to OpenStax Precalculus 2e and Precálculo 2ed (CC BY-NC-SA 4.0).',
      spanishNote: 'Spanish translation not yet reviewed.'
    },
    es: {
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
      tagline: 'Ayuda gratis de precálculo que te enseña cómo, no solo la respuesta.',
      promises: ['Gratis para siempre', 'Problemas ilimitados', 'Sin registrarte', 'Funciona sin internet'],
      course: 'MATH&141 Precálculo I · Ecuaciones exponenciales y logarítmicas (OpenStax 4.1, 4.6, 4.7)',
      ownTitle: 'Escribe tu propio problema',
      ownHelp: 'De tu tarea o tus notas. Usa las teclas de abajo para potencias y logaritmos.',
      ownGo: 'Ayúdame con esto',
      practiceTitle: 'O practica por tipo',
      practiceHelp: 'Problemas nuevos cada vez, al estilo de tus repasos de examen.',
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
      offlineReady: 'Listo para funcionar sin internet.', installHint: 'Consejo: en el menú del navegador elige "Agregar a la pantalla de inicio" y se abre como una app.',
      worksheetTitle: 'Hoja de práctica', worksheetKey: 'Respuestas', worksheetScan: 'Escanea para ver las respuestas',
      worksheetName: 'Nombre', printNow: 'Imprimir',
      notSupported: 'Esto todavía no coincide con uno de los seis tipos, pero Comprobar mi trabajo sigue funcionando: encontró las soluciones probando números.',
      noSolution: 'No pude encontrar una solución real. Puede que no exista. Todavía puedes escribir tus líneas.',
      parseError: 'No pude leer eso. Revisa los paréntesis o usa las teclas de abajo.',
      notEquation: 'Escribe una ecuación con x y un signo =, como log_2(x) = 5.',
      credits: 'Hecho para estudiantes de MATH&141. Gratis para siempre. Los enlaces del libro van a OpenStax Precalculus 2e y Precálculo 2ed (CC BY-NC-SA 4.0).',
      spanishNote: 'La traducción al español aún no ha sido revisada.'
    }
  };

  var api = { EXHIBITS: EXHIBITS, MORE_EXHIBITS: MORE_EXHIBITS, REFRESHERS: REFRESHERS, UI: UI };
  root.ODM = root.ODM || {};
  root.ODM.content = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
