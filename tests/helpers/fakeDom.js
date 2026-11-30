'use strict';

function createCanvasContext() {
    return {
        fillStyle: '',
        strokeStyle: '',
        lineWidth: 1,
        createRadialGradient() {
            return { addColorStop() {} };
        },
        createLinearGradient() {
            return { addColorStop() {} };
        },
        fillRect() {},
        strokeRect() {},
        clearRect() {},
        beginPath() {},
        closePath() {},
        arc() {},
        fill() {},
        stroke() {},
        moveTo() {},
        lineTo() {},
        quadraticCurveTo() {},
        drawImage() {},
        save() {},
        restore() {},
        translate() {},
        rotate() {},
        scale() {},
        setTransform() {}
    };
}

function createElement(tagName = 'div') {
    const listeners = {};
    const attributes = {};
    const element = {
        tagName: String(tagName).toUpperCase(),
        id: '',
        className: '',
        style: {},
        children: [],
        parentNode: null,
        innerHTML: '',
        textContent: '',
        value: '',
        checked: false,
        disabled: false,
        offsetWidth: 100,
        offsetHeight: 20,
        dataset: {},
        classList: (() => {
            const classes = new Set();
            return {
                add(nome) {
                    classes.add(nome);
                    element.className = Array.from(classes).join(' ');
                },
                remove(nome) {
                    classes.delete(nome);
                    element.className = Array.from(classes).join(' ');
                },
                toggle(nome, forcar) {
                    const ativo = forcar === undefined ? !classes.has(nome) : !!forcar;
                    if (ativo) classes.add(nome);
                    else classes.delete(nome);
                    element.className = Array.from(classes).join(' ');
                    return ativo;
                },
                contains(nome) {
                    return classes.has(nome);
                }
            };
        })(),
        appendChild(child) {
            if (child) {
                child.parentNode = element;
                element.children.push(child);
            }
            return child;
        },
        removeChild(child) {
            const index = element.children.indexOf(child);
            if (index !== -1) element.children.splice(index, 1);
            if (child) child.parentNode = null;
            return child;
        },
        remove() {
            if (element.parentNode) {
                element.parentNode.removeChild(element);
            }
        },
        addEventListener(type, callback) {
            if (!listeners[type]) listeners[type] = [];
            listeners[type].push(callback);
        },
        removeEventListener(type, callback) {
            const list = listeners[type] || [];
            const index = list.indexOf(callback);
            if (index !== -1) list.splice(index, 1);
        },
        dispatchEvent(event) {
            const type = event && event.type;
            (listeners[type] || []).forEach((callback) => callback(event));
            return true;
        },
        querySelector() {
            return null;
        },
        querySelectorAll() {
            return [];
        },
        setAttribute(name, value) {
            attributes[name] = String(value);
            element[name] = value;
        },
        getAttribute(name) {
            return Object.prototype.hasOwnProperty.call(attributes, name) ? attributes[name] : null;
        },
        getContext() {
            return createCanvasContext();
        },
        focus() {},
        blur() {},
        _listeners: listeners,
        _attributes: attributes
    };
    return element;
}

function createDocument() {
    const elementsById = new Map();
    const body = createElement('body');
    const head = createElement('head');
    const documentElement = createElement('html');

    documentElement.requestFullscreen = () => Promise.resolve();

    const document = {
        body,
        head,
        documentElement,
        readyState: 'complete',
        fullscreenElement: null,
        getElementById(id) {
            return elementsById.get(String(id)) || null;
        },
        querySelector(selector) {
            if (typeof selector === 'string' && selector.startsWith('#')) {
                return elementsById.get(selector.slice(1)) || null;
            }
            return null;
        },
        querySelectorAll() {
            return [];
        },
        createElement(tagName) {
            return createElement(tagName);
        },
        createTextNode(text) {
            return createElement('#text');
        },
        addEventListener() {},
        removeEventListener() {},
        exitFullscreen() {
            document.fullscreenElement = null;
            return Promise.resolve();
        },
        _ids: elementsById,
        _set(id, element) {
            const value = element || createElement('div');
            value.id = id;
            elementsById.set(String(id), value);
            return value;
        }
    };

    return document;
}

function createLocalStorage(initial = {}) {
    const store = new Map(Object.entries(initial));
    return {
        getItem(key) {
            return store.has(String(key)) ? store.get(String(key)) : null;
        },
        setItem(key, value) {
            store.set(String(key), String(value));
        },
        removeItem(key) {
            store.delete(String(key));
        },
        clear() {
            store.clear();
        },
        key(index) {
            return Array.from(store.keys())[index] || null;
        },
        get length() {
            return store.size;
        },
        _store: store,
        dump() {
            return Object.fromEntries(store);
        }
    };
}

module.exports = {
    createCanvasContext,
    createElement,
    createDocument,
    createLocalStorage
};
