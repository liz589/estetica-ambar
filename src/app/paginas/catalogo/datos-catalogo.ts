interface Categoria {
  nombre: string;
  descripcion: string;
  imagen: string;
  textoAlternativo: string;
}

interface Servicio {
  categoria: string;
  nombre: string;
  descripcion: string;
  duracion: number;
  permiteEfecto?: boolean;
}

export const categorias: Record<string, Categoria> = {
  manicura: {
    nombre: 'Manicura',
    descripcion:
      'Cuida tus manos y elige el acabado que mejor refleje tu estilo.',
    imagen: 'imagenes/manicura.webp',
    textoAlternativo: 'Manos con manicura'
  },

  pedicura: {
    nombre: 'Pedicura',
    descripcion:
      'Un momento de cuidado para lucir unos pies suaves y arreglados.',
    imagen: 'imagenes/pedicura.webp',
    textoAlternativo: 'Tratamiento de pedicura'
  },

  cejas: {
    nombre: 'Cejas',
    descripcion:
      'Define y realza tu mirada con un diseño personalizado.',
    imagen: 'imagenes/cejas.webp',
    textoAlternativo: 'Cejas diseñadas y definidas'
  },

  pestanas: {
    nombre: 'Pestañas',
    descripcion:
      'Realza tu mirada con extensiones o con la curvatura de tus pestañas naturales.',
    imagen: 'imagenes/pestanas.webp',
    textoAlternativo: 'Pestañas curvadas y definidas'
  }
};

export const servicios: Record<string, Servicio> = {
  'manicura-tradicional': {
    categoria: 'manicura',
    nombre: 'Esmaltado tradicional',
    descripcion:
      'Limado, cuidado de cutículas y aplicación de esmalte tradicional.',
    duracion: 45
  },

  'manicura-gel': {
    categoria: 'manicura',
    nombre: 'Esmaltado en gel',
    descripcion:
      'Preparación de la uña natural y aplicación de esmalte en gel.',
    duracion: 60
  },

  'manicura-poligel': {
    categoria: 'manicura',
    nombre: 'Uñas en poligel',
    descripcion:
      'Construcción y diseño de uñas con poligel.',
    duracion: 90
  },

  'manicura-acrilico': {
    categoria: 'manicura',
    nombre: 'Uñas acrílicas',
    descripcion:
      'Extensión y diseño de uñas con sistema acrílico.',
    duracion: 120
  },

  'pedicura-tradicional': {
    categoria: 'pedicura',
    nombre: 'Pedicura tradicional',
    descripcion:
      'Cuidado de uñas y cutículas con esmaltado tradicional.',
    duracion: 60
  },

  'pedicura-gel': {
    categoria: 'pedicura',
    nombre: 'Pedicura en gel',
    descripcion:
      'Cuidado de los pies y aplicación de esmalte en gel.',
    duracion: 75
  },

  'cejas-diseno': {
    categoria: 'cejas',
    nombre: 'Diseño y depilación',
    descripcion:
      'Diseño de cejas y depilación para definir su forma.',
    duracion: 30
  },

  'cejas-microblading': {
    categoria: 'cejas',
    nombre: 'Microblading',
    descripcion:
      'Técnica de pigmentación con efecto de trazos similares al pelo.',
    duracion: 120
  },

  'cejas-laminado': {
    categoria: 'cejas',
    nombre: 'Laminado de cejas',
    descripcion:
      'Peinado y fijación del vello para lograr una apariencia definida.',
    duracion: 45
  },

  'pestanas-clasicas': {
    categoria: 'pestanas',
    nombre: 'Extensiones clásicas',
    descripcion:
      'Aplicación de una extensión por pestaña natural.',
    duracion: 120,
    permiteEfecto: true
  },

  'pestanas-hibridas': {
    categoria: 'pestanas',
    nombre: 'Extensiones híbridas',
    descripcion:
      'Combinación de extensiones clásicas y abanicos de volumen.',
    duracion: 150,
    permiteEfecto: true
  },

  'pestanas-volumen': {
    categoria: 'pestanas',
    nombre: 'Extensiones de volumen',
    descripcion:
      'Aplicación de abanicos para una mirada con mayor densidad.',
    duracion: 180,
    permiteEfecto: true
  },

  'pestanas-lifting': {
    categoria: 'pestanas',
    nombre: 'Lifting de pestañas',
    descripcion:
      'Curvatura de las pestañas naturales para realzar la mirada.',
    duracion: 60,
    permiteEfecto: false
  }
};
export const efectosPestanas: Record<string, string> = {
  natural: 'Natural',
  'ojo-de-gato': 'Ojo de gato',
  muneca: 'Muñeca',
  wispy: 'Wispy'
};