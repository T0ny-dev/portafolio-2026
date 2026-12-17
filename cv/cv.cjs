/* My CV in two languages. `node cv/cv.cjs` writes cv/cv-en.html and cv/cv-es.html.
   To get the PDF: open each one in Chrome, print, "Save as PDF", into public/. */
const fs = require('fs'), path = require('path')
const t = (en, es) => ({ en, es })
const labels = {
  title: t('Full stack developer: web scraping and AI agents', 'Desarrollador full stack: web scraping y agentes de IA'),
  place: t('Reynosa, Mexico', 'Reynosa, México'),
  profile: t('Profile', 'Perfil'), work: t('Experience', 'Experiencia'), products: t('Products', 'Productos'), skills: t('Skills', 'Habilidades'),
  education: t('Education', 'Educación'), certs: t('Certificates', 'Certificaciones'), more: t('Awards and community', 'Logros y comunidad'), langs: t('Languages', 'Idiomas'),
}
const profile = t(
  'Developer with 6 years of experience in web scraping, full stack development and digital products, from the first idea to the first sale. I have built more than 100 data collection systems for Latin America. I am the founder of Loomin, a CRM with AI agents, and I teach software development at a university.',
  'Desarrollador con 6 años de experiencia en web scraping, desarrollo full stack y productos digitales, desde la primera idea hasta la primera venta. He creado más de 100 sistemas de extracción de datos para Latinoamérica. Soy fundador de Loomin, un CRM con agentes de IA, y doy clases de desarrollo de software en una universidad.')
const work = [
  [t('Jul 2026 – Present', 'jul 2026 – actual'), t('Scraper Developer, contractor', 'Desarrollador de scrapers, contratista'), 'Magnar', [
    t('Built more than 100 automated systems that collect data from Mexico, Brazil, Argentina, Colombia, Ecuador and other countries.', 'Desarrollé más de 100 sistemas automatizados que extraen información de México, Brasil, Argentina, Colombia, Ecuador y otros países.'),
    t('Use Puppeteer for interactive sites and Axios for direct requests. Deliver clean data in JSON, CSV and SQL.', 'Uso Puppeteer para sitios interactivos y Axios para peticiones directas. Entrego datos organizados en JSON, CSV y SQL.')]],
  [t('Feb 2026 – Present', 'feb 2026 – actual'), t('Software Development Teacher, part-time', 'Profesor de desarrollo de software, jornada parcial'), 'Universidad Frontera Norte', [
    t('Design and teach courses on databases, programming and software engineering for systems, industrial and logistics students.', 'Diseño e imparto materias de bases de datos, programación e ingeniería de software para alumnos de sistemas, industrial y logística.'),
    t('Brought IBM Bob to the classroom. Took part with a student in the regional phase of ExpoCiencias Tamaulipas 2026.', 'Llevé IBM Bob al aula. Participé con un alumno en la fase regional de ExpoCiencias Tamaulipas 2026.')]],
  [t('Jan 2026 – Present', 'ene 2026 – actual'), t('Technology Coordinator and Instructor, remote', 'Coordinador de tecnología e instructor, remoto'), t('CICADE International Business Center, Texas', 'CICADE International Business Center, Texas'), [
    t('Take care of security and infrastructure, and coordinate the technology needs of the startups in the incubator.', 'Cuido la seguridad y la infraestructura, y coordino las necesidades tecnológicas de las startups de la incubadora.')]],
  [t('Jan 2026 – Apr 2026', 'ene 2026 – abr 2026'), t('Technical Founder', 'Fundador técnico'), 'Octasuite', [
    t('Designed and built a modular SaaS for small businesses. It was the first version of what is now Loomin.', 'Diseñé y construí un SaaS modular para pymes. Fue la primera versión de lo que hoy es Loomin.')]],
  [t('Feb 2025 – Jan 2026', 'feb 2025 – ene 2026'), t('Co-founder and Tech Partner', 'Cofundador y socio tecnológico'), 'EMEFEST', [
    t('Co-founded a marketing and business event in Reynosa’s convention center. Built the platform for the 2025 edition: schedule, interactive map, virtual stands and rewards.', 'Cofundé un evento de marketing y emprendimiento en el centro de convenciones de Reynosa. Creé la plataforma de la edición 2025: itinerario, mapa interactivo, stands virtuales y recompensas.')]],
  [t('Jan 2025 – Jun 2025', 'ene 2025 – jun 2025'), t('Front-end Developer', 'Desarrollador front-end'), 'CheersChat', [
    t('Designed and coded an app to find local places and meet people, with Flutter, Dart and React.', 'Diseñé y programé una app para descubrir lugares locales y conocer gente, con Flutter, Dart y React.')]],
  [t('Apr 2024 – Jan 2025', 'abr 2024 – ene 2025'), t('Web Development Consultant', 'Consultor de desarrollo web'), 'Nexus Marketing', [
    t('Led technology products and projects for the agency’s clients. Built my first AI agent, with RAG and a vector database.', 'Lideré productos y proyectos tecnológicos para los clientes de la agencia. Construí mi primer agente de IA, con RAG y base de datos vectorial.')]],
  [t('Feb 2023 – Apr 2024', 'feb 2023 – abr 2024'), t('Business Center Coordinator', 'Coordinador del centro de negocios'), 'Universidad Tamaulipeca', [
    t('Helped create the department from zero and make it profitable. One project with USICAMM trained more than 1,500 teachers.', 'Ayudé a crear el departamento desde cero y hacerlo rentable. Un proyecto con USICAMM capacitó a más de 1,500 maestros.'),
    t('Built a digital kiosk with face login and a survey app, with React and Firebase.', 'Desarrollé un kiosco digital con autenticación facial y una app de encuestas, con React y Firebase.')]],
  [t('Oct 2021 – Jul 2022', 'oct 2021 – jul 2022'), t('Founding Member', 'Miembro fundador'), 'Bym Group', [
    t('Set up online learning platforms with Moodle and WordPress. Trained 15 lawyers online.', 'Implementé plataformas de aprendizaje con Moodle y WordPress. Capacité a 15 abogados en línea.')]],
  [t('Jan 2020 – Oct 2021', 'ene 2020 – oct 2021'), t('Freelance Web Developer', 'Desarrollador web freelance'), t('Independent', 'Independiente'), [
    t('Made websites for local companies with HTML, CSS, JavaScript, WordPress and Shopify. Created and taught a WordPress course.', 'Hice sitios web para empresas locales con HTML, CSS, JavaScript, WordPress y Shopify. Creé e impartí un curso de WordPress.')]],
  [t('Jul 2018 – Jun 2020', 'jul 2018 – jun 2020'), t('Incubator Coordinator and Instructor', 'Coordinador de incubadora e instructor'), 'CICADE Reynosa', [
    t('Trained 373 entrepreneurs and supported 60 projects led by women. Represented the state at National Entrepreneur Week.', 'Capacité a 373 emprendedores y apoyé 60 proyectos de mujeres emprendedoras. Representé al estado en la Semana Nacional del Emprendedor.')]],
  [t('Jun 2016 – Apr 2018', 'jun 2016 – abr 2018'), t('Lean Manufacturing Technician', 'Técnico de Lean Manufacturing'), 'Corning', [
    t('Started as a material handler. Then worked on line balancing, VSM, 5S, SMED and root cause analysis.', 'Empecé como materialista. Después trabajé en balanceo de líneas, VSM, 5S, SMED y análisis de causa raíz.')]],
]
const products = [
  ['Loomin', t('CRM with AI agents that answers customers and gets payments with CoDi. Closed beta with the first customers.', 'CRM con agentes de IA que atiende clientes y cobra con CoDi. Beta cerrada con los primeros clientes.')],
  ['Puppeter', t('Desktop studio that creates and animates 3D characters and exports videos with AI. Electron, React, TypeScript, Three.js and Claude API.', 'Estudio de escritorio que crea y anima personajes 3D y exporta videos con IA. Electron, React, TypeScript, Three.js y Claude API.')],
  ['Money Chat', t('Encrypted chat to send and ask for money on the Stellar network. One of the 50 products of Stellar’s BAF bootcamp in Latin America.', 'Chat cifrado para enviar y pedir dinero en la red Stellar. Uno de los 50 productos del bootcamp BAF de Stellar en Latinoamérica.')],
]
const skills = [
  [t('Development', 'Desarrollo'), t('JavaScript, TypeScript, Node.js, Express, React, PostgreSQL, Firebase, Flutter, Electron', 'JavaScript, TypeScript, Node.js, Express, React, PostgreSQL, Firebase, Flutter, Electron')],
  [t('Data and scraping', 'Datos y scraping'), t('Puppeteer, Axios, HTML parsing, JSON, CSV, SQL', 'Puppeteer, Axios, procesamiento de HTML, JSON, CSV, SQL')],
  [t('AI', 'IA'), t('Agents, RAG, vector databases, automation, Claude API', 'Agentes, RAG, bases de datos vectoriales, automatización, Claude API')],
  [t('Other', 'Otras'), t('Testing, UX/UI design, WordPress, teaching, Lean and Six Sigma', 'Testing, diseño UX/UI, WordPress, docencia, Lean y Six Sigma')],
]
const education = [
  ['2023 – 2024', t('Master’s in Educational Technology', 'Maestría en Tecnología Educativa'), 'Utel'],
  ['2022', t('Full Stack Developer bootcamp (PostgreSQL, Express, React, Node)', 'Bootcamp Full Stack Developer (PostgreSQL, Express, React, Node)'), 'LarnU'],
  ['2016 – 2019', t('Industrial Engineering and Management', 'Ingeniería Industrial y Administración'), 'Utel'],
]
const certs = [
  t('Build an AI Agent, and Make Agentic AI Work for You, IBM (2026)', 'Build an AI Agent y Make Agentic AI Work for You, IBM (2026)'),
  t('Cybersecurity Fundamentals, Accenture (2025)', 'Fundamentos de Ciberseguridad, Accenture (2025)'),
  t('Data Analytics, Google (2024)', 'Análisis de Datos, Google (2024)'),
  t('Ethical Hacking, LarnU (2022)', 'Hacking ético, LarnU (2022)'),
  t('Green Belt, Corning CLC. Six Sigma Black Belt, ALFRA Lean Advisors', 'Green Belt, Corning CLC. Six Sigma Black Belt, ALFRA Lean Advisors'),
]
const more = [
  t('3rd place at the Hackeando Brechas hackathon by Ucamp and Globant, with LaborCamp (2023)', '3.er lugar en el hackathon Hackeando Brechas de Ucamp y Globant, con LaborCamp (2023)'),
  t('Finalist at the Ucamp hackathon, with a training platform for people with visual disabilities (2022)', 'Finalista en el hackathon de Ucamp, con una plataforma de capacitación para personas con discapacidad visual (2022)'),
  t('Volunteer at Una Vida, Una Historia for 10 years', '10 años como voluntario en Una Vida, Una Historia'),
]
const css = `@page{size:Letter;margin:15mm 17mm}
*{box-sizing:border-box}body{margin:0 auto;max-width:182mm;font:9.6pt/1.42 "Segoe UI",Arial,sans-serif;color:#111;background:#fff}
h1,h2,h3,p,ul{margin:0;padding:0}a{color:inherit;text-decoration:none}
h1{font-size:25pt;line-height:1.1;font-weight:700;letter-spacing:-.02em}
.title{margin-top:3pt;font-size:12pt}
.contact{margin-top:7pt;padding-bottom:10pt;border-bottom:1.2pt solid #111}
.contact a,.contact span{margin-right:14pt;white-space:nowrap}
section{margin-top:12pt}
h2{font-size:12pt;font-weight:700;margin-bottom:5pt;break-after:avoid}
.job{break-inside:avoid;margin-bottom:7pt}
.job header{display:flex;justify-content:space-between;gap:12pt}.job time{white-space:nowrap;color:#444}
h3{font-size:10pt;font-weight:700}h3 span{font-weight:400}
ul{list-style:none}li{padding-left:9pt;text-indent:-9pt}li::before{content:"–";display:inline-block;width:9pt;text-indent:0}
.line{margin-bottom:2.5pt}`
const out = lang => {
  const g = x => typeof x === 'string' ? x : x[lang]
  const sec = (k, html, cls = '') => `<section class="${cls}"><h2>${g(labels[k])}</h2>${html}</section>`
  const line = (a, b) => `<p class="line"><b>${a}.</b> ${b}</p>`
  return `<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><title>Antonio Rodríguez Avilés, CV</title><style>${css}</style></head><body>
<h1>Antonio Rodríguez Avilés</h1><p class="title">${g(labels.title)}</p>
<p class="contact"><span>${g(labels.place)}</span> <a href="mailto:antonioraweb@gmail.com">antonioraweb@gmail.com</a> <a href="https://www.linkedin.com/in/antoniora-me/">linkedin.com/in/antoniora-me</a> <a href="https://github.com/T0ny-dev">github.com/T0ny-dev</a></p>
${sec('profile', `<p>${g(profile)}</p>`)}
${sec('work', work.map(([d, r, c, l]) => `<div class="job"><header><h3>${g(r)}, <span>${g(c)}</span></h3><time>${g(d)}</time></header><ul>${l.map(x => `<li>${g(x)}</li>`).join('')}</ul></div>`).join(''))}
${sec('products', products.map(([n, d]) => line(n, g(d))).join(''))}
${sec('skills', skills.map(([n, d]) => line(g(n), g(d))).join(''))}
${sec('education', education.map(([d, n, s]) => `<div class="job" style="margin-bottom:2.5pt"><header><h3>${g(n)}, <span>${s}</span></h3><time>${d}</time></header></div>`).join(''))}
${sec('certs', `<ul>${certs.map(x => `<li>${g(x)}</li>`).join('')}</ul>`)}
${sec('more', `<ul>${more.map(x => `<li>${g(x)}</li>`).join('')}</ul>`)}
${sec('langs', `<p>${g(t('Spanish, native. English, B1.', 'Español, nativo. Inglés, B1.'))}</p>`)}
</body></html>`
}
for (const l of ['en', 'es']) fs.writeFileSync(path.join(__dirname, `cv-${l}.html`), out(l))
