import './styles/base.css';
import { demarrer } from './app';
import { creerStockage, demanderPersistance } from './donnees/stockage';

void demanderPersistance();

demarrer(document.getElementById('app')!, creerStockage(localStorage));
