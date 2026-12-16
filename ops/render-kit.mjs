import {readFileSync} from 'node:fs';
import {renderPage} from './contenido.mjs';

process.stdout.write(renderPage(readFileSync(0,'utf8'),'ops/media-kit.html'));
