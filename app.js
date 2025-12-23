
class Queue {
  constructor() {
    this._items = [];
    this._head = 0; 
  }

  
  enqueue(item) {
    this._items.push(item);
  }

  
  dequeue() {
    if (this.isEmpty()) return null;
    const item = this._items[this._head];
    this._head++;
   
    if (this._head > 20 && this._head * 2 > this._items.length) {
      this._items = this._items.slice(this._head);
      this._head = 0;
    }
    return item;
  }

  
  peek() {
    return this.isEmpty() ? null : this._items[this._head];
  }

  
  size() {
    return this._items.length - this._head;
  }

  isEmpty() {
    return this.size() === 0;
  }

  
  toArray() {
    return this._items.slice(this._head);
  }
}


const AVG_TABLE_TIME_MIN = 10; 


const queue = new Queue();


const analytics = {
  totalServed: 0,
  peakQueueLength: 0,
  totalWaitMinutesAccumulated: 0, 
  totalGroupsServed: 0,
  totalGroupSize: 0,
};


const joinTimes = new Map();
let idCounter = 1;



const $ = (selector) => document.querySelector(selector);

const joinForm = $("#joinForm");
const nameInput = $("#name");
const sizeInput = $("#size");
const customerStatusEl = $("#customerStatus");
const yourPositionEl = $("#yourPosition");
const yourWaitEl = $("#yourWait");
const statusNoteEl = $("#statusNote");

const seatNextBtn = $("#seatNextBtn");
const clearQueueBtn = $("#clearQueueBtn");
const waitingCountEl = $("#waitingCount");
const nextCustomerEl = $("#nextCustomer");
const queueListEl = $("#queueList");

const totalServedEl = $("#totalServed");
const peakQueueEl = $("#peakQueue");
const avgWaitEl = $("#avgWait");
const avgGroupEl = $("#avgGroup");

const yearEl = $("#year");

let currentCustomerId = null;


function minutesToNiceString(minutes) {
  if (!Number.isFinite(minutes) || minutes < 0) return "0 min";
  if (minutes < 1) return "< 1 min";
  if (minutes < 60) return `${Math.round(minutes)} min`;
  const hrs = Math.floor(minutes / 60);
  const mins = Math.round(minutes % 60);
  if (mins === 0) return `${hrs} hr${hrs > 1 ? "s" : ""}`;
  return `${hrs} hr ${mins} min`;
}

function estimateWaitForPosition(position) {
  if (position <= 0) return 0;
  
  return (position - 1) * AVG_TABLE_TIME_MIN;
}

function renderQueue() {
  const items = queue.toArray();

  
  const size = items.length;
  waitingCountEl.textContent = String(size);

  const next = queue.peek();
  if (next) {
    nextCustomerEl.textContent = `${next.name} (${next.size})`;
  } else {
    nextCustomerEl.textContent = "–";
  }

  
  if (size > analytics.peakQueueLength) {
    analytics.peakQueueLength = size;
  }

  
  queueListEl.innerHTML = "";

  if (!items.length) {
    queueListEl.classList.add("empty");
    const li = document.createElement("li");
    li.className = "empty-message";
    li.textContent = "No customers in queue yet.";
    queueListEl.appendChild(li);
  } else {
    queueListEl.classList.remove("empty");
    items.forEach((customer, idx) => {
      const li = document.createElement("li");
      li.className = "queue-item";
      if (idx === 0) {
        li.classList.add("highlight-next");
      }

      const position = idx + 1;
      const estWait = estimateWaitForPosition(position);

      const main = document.createElement("div");
      main.className = "queue-main";

      const badge = document.createElement("div");
      badge.className = "badge-pos";
      badge.textContent = position;

      const details = document.createElement("div");
      details.className = "queue-details";

      const nameEl = document.createElement("span");
      nameEl.className = "queue-name";
      nameEl.textContent = customer.name;

      const meta = document.createElement("span");
      meta.className = "queue-meta";
      meta.innerHTML = `<span>${customer.size} people</span><span>~${minutesToNiceString(
        estWait
      )}</span>`;

      details.appendChild(nameEl);
      details.appendChild(meta);

      main.appendChild(badge);
      main.appendChild(details);

      const actions = document.createElement("div");
      actions.className = "queue-actions";

      if (idx === 0) {
        const tag = document.createElement("span");
        tag.className = "tag-next";
        tag.textContent = "Next";
        actions.appendChild(tag);
      }

      const removeBtn = document.createElement("button");
      removeBtn.className = "btn-circle danger";
      removeBtn.title = "Remove no‑show";
      removeBtn.textContent = "×";
      removeBtn.addEventListener("click", () => {
        removeCustomerById(customer.id);
      });

      actions.appendChild(removeBtn);

      li.appendChild(main);
      li.appendChild(actions);

      queueListEl.appendChild(li);
    });
  }

  renderAnalytics();
  updateCurrentCustomerStatus();
}

function renderAnalytics() {
  totalServedEl.textContent = String(analytics.totalServed);
  peakQueueEl.textContent = String(analytics.peakQueueLength);

  const avgWait =
    analytics.totalGroupsServed === 0
      ? 0
      : analytics.totalWaitMinutesAccumulated / analytics.totalGroupsServed;
  avgWaitEl.textContent = minutesToNiceString(avgWait);

  const avgGroup =
    analytics.totalGroupsServed === 0
      ? 0
      : analytics.totalGroupSize / analytics.totalGroupsServed;
  avgGroupEl.textContent = avgGroup.toFixed(1);
}

function updateCurrentCustomerStatus() {
  if (!currentCustomerId) {
    customerStatusEl.classList.add("hidden");
    return;
  }

  const items = queue.toArray();
  const idx = items.findIndex((c) => c.id === currentCustomerId);

  if (idx === -1) {
    
    customerStatusEl.classList.remove("hidden");
    yourPositionEl.textContent = "Not in queue";
    yourWaitEl.textContent = "–";
    statusNoteEl.textContent =
      "You have already been seated or removed from the queue.";
    statusNoteEl.style.color = "#4ade80";
    return;
  }

  const position = idx + 1;
  const estWait = estimateWaitForPosition(position);

  customerStatusEl.classList.remove("hidden");
  yourPositionEl.textContent = String(position);
  yourWaitEl.textContent = minutesToNiceString(estWait);

  if (position === 1) {
    statusNoteEl.textContent = "You are next! Please stay nearby.";
    statusNoteEl.style.color = "#4ade80";
  } else {
    statusNoteEl.textContent =
      "Relax while we prepare your table. You’ll move up automatically.";
    statusNoteEl.style.color = "";
  }
}



function addCustomer(name, size) {
  const customer = {
    id: `c_${idCounter++}`,
    name: name.trim(),
    size,
  };
  queue.enqueue(customer);
  joinTimes.set(customer.id, Date.now());

  
  currentCustomerId = customer.id;

  renderQueue();
}

function seatNextCustomer() {
  const customer = queue.dequeue();
  if (!customer) return;

  const joinedAt = joinTimes.get(customer.id);
  if (joinedAt) {
    const minutesWaited = (Date.now() - joinedAt) / 1000 / 60;
    analytics.totalWaitMinutesAccumulated += Math.max(0, minutesWaited);
    joinTimes.delete(customer.id);
  }

  analytics.totalServed += 1;
  analytics.totalGroupsServed += 1;
  analytics.totalGroupSize += customer.size;

  renderQueue();
}

function removeCustomerById(id) {
  const items = queue.toArray();
  const filtered = items.filter((c) => c.id !== id);

  
  queue._items = filtered;
  queue._head = 0;

  joinTimes.delete(id);

  
  if (currentCustomerId === id) {
    currentCustomerId = null;
  }

  renderQueue();
}

function clearQueue() {
  queue._items = [];
  queue._head = 0;
  joinTimes.clear();
  currentCustomerId = null;
  renderQueue();
}



joinForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const name = nameInput.value.trim();
  const size = Number(sizeInput.value);

  if (!name || !Number.isFinite(size) || size <= 0) return;

  addCustomer(name, Math.round(size));

  
  nameInput.value = "";
  sizeInput.value = "";
  nameInput.focus();
});

seatNextBtn.addEventListener("click", () => {
  seatNextCustomer();
});

clearQueueBtn.addEventListener("click", () => {
  if (queue.isEmpty()) return;
  const ok = window.confirm(
    "Clear the entire queue? This will remove all waiting customers."
  );
  if (!ok) return;
  clearQueue();
});



function init() {
  yearEl.textContent = new Date().getFullYear();
  renderQueue();

  
  setInterval(() => {
    updateCurrentCustomerStatus();
  }, 30_000); 
}

window.addEventListener("DOMContentLoaded", init);



