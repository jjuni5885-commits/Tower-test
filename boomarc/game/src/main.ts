// 시작점: 캔버스에 앱을 띄운다
import { App } from './game/app';

const canvas = document.getElementById('game') as HTMLCanvasElement;
const app = new App(canvas);
(window as unknown as { __boomarc: App }).__boomarc = app;
