// If you are not using the default export, you must use curly braces.
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import Root from './Root.jsx';
import Model from './Model.js';
import Control from './Control.js';
import './styles.css';

const LENIENT = true;

const model = new Model();
const control = new Control(model);
const view = <Root control={control} />;
if (!LENIENT) <StrictMode>{view}</StrictMode>;
const container = document.getElementById('root');
const root = createRoot(container);
root.render(view);
