import './style.css';
import { runPart1 } from './parts/part1.js';
import { runPart2 } from './parts/part2.js';
import { runPart3 } from './parts/part3.js';
import { runPart4 } from './parts/part4.js';

const params = new URLSearchParams(location.search);
const part = (params.get('part') || '1').trim();

function showControls(p) {
  const p1 = document.querySelector('#part1-controls');
  const p2 = document.querySelector('#part2-controls');
  const p4 = document.querySelector('#part4-controls');
  p1.style.display = (p === '1' || p === '3') ? 'block' : 'none';
  p2.style.display = (p === '2') ? 'block' : 'none';
  p4.style.display = (p === '4') ? 'block' : 'none';
}
showControls(part);

switch (part) {
  case '1': runPart1(); break;
  case '2': runPart2(); break;
  case '3': runPart3(); break;
  case '4': runPart4(); break;
  default:  runPart1(); break;
}
