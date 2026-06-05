
import React from 'react';

export const Header: React.FC = () => (
  <header className="text-center">
    <h1 className="text-4xl sm:text-5xl font-bold bg-gradient-to-r from-purple-400 to-pink-500 text-transparent bg-clip-text">
      Cartooninator IA Picante
    </h1>
    <p className="mt-2 text-indigo-300 text-lg">
      Describe una escena. La dibujaremos y le añadiremos un chiste de gusto cuestionable.
    </p>
  </header>
);