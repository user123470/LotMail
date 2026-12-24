'use strict';
// Urutan cadangan: kalau yang pertama gagal, pakai berikutnya.
const PROVIDERS = ['mailslurp', 'guerrilla', 'https://api.mail.tm', 'https://api.mail.gw'];
const STORE_KEY = 'tempmail_accounts_v1';
const $ = id => document.getElementById(id);
const sleep = ms => new Promise(r => setTimeout(r, ms));

let accounts = [];
let active = null;          // address
let open_id = null;         // message id
const inboxes = new Map();  // address -> messages
let cursor = 0;
let making = false;
