// Variáveis globais
let items = [];
let editingItemId = null;

// Elementos DOM
const itemsContainer = document.getElementById('items-container');
const addItemBtn = document.getElementById('add-item-btn');
const itemModal = document.getElementById('item-modal');
const itemForm = document.getElementById('item-form');
const cancelBtn = document.getElementById('cancel-btn');
const clearListBtn = document.getElementById('clear-list');
const pendingTotalEl = document.getElementById('pending-total');
const completedTotalEl = document.getElementById('completed-total');

// Inicialização
document.addEventListener('DOMContentLoaded', () => {
    loadItemsFromStorage();
    renderItems();
    updateTotals();
    
    // Event Listeners
    addItemBtn.addEventListener('click', openAddModal);
    cancelBtn.addEventListener('click', closeModal);
    itemForm.addEventListener('submit', handleFormSubmit);
    clearListBtn.addEventListener('click', clearAllItems);
});

// Funções para gerenciar itens
function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

function createItem(name, measure, quantity, price) {
    return {
        id: generateId(),
        name: name.toUpperCase(),
        measure,
        quantity: parseFloat(quantity),
        price: parseFloat(price) || 0,
        completed: false
    };
}

function addItem(item) {
    items.push(item);
    saveItemsToStorage();
    renderItems();
    updateTotals();
    closeModal();
}

function updateItem(id, updatedData) {
    const itemIndex = items.findIndex(item => item.id === id);
    if (itemIndex !== -1) {
        items[itemIndex] = { ...items[itemIndex], ...updatedData };
        saveItemsToStorage();
        renderItems();
        updateTotals();
    }
}

function deleteItem(id) {
    items = items.filter(item => item.id !== id);
    saveItemsToStorage();
    renderItems();
    updateTotals();
}

function toggleItemCompleted(id) {
    const item = items.find(item => item.id === id);
    if (item && item.price > 0) {
        item.completed = !item.completed;
        
        // Reordenar: itens não completados primeiro
        const completedItems = items.filter(i => i.completed);
        const pendingItems = items.filter(i => !i.completed);
        items = [...pendingItems, ...completedItems];
        
        saveItemsToStorage();
        renderItems();
        updateTotals();
    }
}

function clearAllItems() {
    if (confirm('Tem certeza que deseja limpar toda a lista?')) {
        items = [];
        saveItemsToStorage();
        renderItems();
        updateTotals();
    }
}

// Funções para o modal
function openAddModal() {
    editingItemId = null;
    document.getElementById('modal-title').textContent = 'Adicionar Item';
    document.getElementById('item-name').value = '';
    document.getElementById('item-measure').value = 'UN';
    document.getElementById('item-quantity').value = '1';
    document.getElementById('item-price').value = '';
    itemModal.style.display = 'flex';
}

function openEditModal(item) {
    editingItemId = item.id;
    document.getElementById('modal-title').textContent = 'Editar Item';
    document.getElementById('item-name').value = item.name;
    document.getElementById('item-measure').value = item.measure;
    document.getElementById('item-quantity').value = item.quantity;
    document.getElementById('item-price').value = item.price.toFixed(2).replace('.', ',');
    itemModal.style.display = 'flex';
}

function closeModal() {
    itemModal.style.display = 'none';
    editingItemId = null;
    itemForm.reset();
}

function handleFormSubmit(e) {
    e.preventDefault();
    
    const name = document.getElementById('item-name').value.trim();
    const measure = document.getElementById('item-measure').value;
    const quantity = document.getElementById('item-quantity').value;
    const price = document.getElementById('item-price').value.replace(',', '.');
    
    if (!name) {
        alert('Por favor, insira o nome do item.');
        return;
    }
    
    if (editingItemId) {
        // Atualizar item existente
        updateItem(editingItemId, {
            name: name.toUpperCase(),
            measure,
            quantity: parseFloat(quantity),
            price: parseFloat(price) || 0
        });
    } else {
        // Adicionar novo item
        const newItem = createItem(name, measure, quantity, price);
        addItem(newItem);
    }
}

// Funções para renderização
function renderItems() {
    itemsContainer.innerHTML = '';
    
    if (items.length === 0) {
        itemsContainer.innerHTML = '<p class="empty-message">Sua lista de compras está vazia. Clique no botão "+" para adicionar itens.</p>';
        return;
    }
    
    items.forEach(item => {
        const itemElement = createItemElement(item);
        itemsContainer.appendChild(itemElement);
    });
}

function createItemElement(item) {
    const itemCard = document.createElement('div');
    itemCard.className = `item-card ${item.completed ? 'completed' : ''}`;
    itemCard.dataset.id = item.id;
    
    const totalValue = (item.quantity * item.price).toFixed(2);
    
    itemCard.innerHTML = `
        <div class="item-header">
            <input type="checkbox" class="item-checkbox" ${item.completed ? 'checked' : ''} ${item.price <= 0 ? 'disabled' : ''}>
            <input type="text" class="item-name" value="${item.name}">
        </div>
        <div class="item-details">
            <div class="detail-group">
                <span class="detail-label">Medida</span>
                <div class="detail-value">
                    <select class="measure-select">
                        <option value="UN" ${item.measure === 'UN' ? 'selected' : ''}>UN</option>
                        <option value="GRAMAS" ${item.measure === 'GRAMAS' ? 'selected' : ''}>GRAMAS</option>
                        <option value="KG" ${item.measure === 'KG' ? 'selected' : ''}>KG</option>
                    </select>
                </div>
            </div>
            <div class="detail-group">
                <span class="detail-label">Quantidade</span>
                <div class="detail-value">
                    <input type="number" class="detail-input quantity-input" min="0" step="0.01" value="${item.quantity}">
                </div>
            </div>
            <div class="detail-group">
                <span class="detail-label">Valor Unitário</span>
                <div class="detail-value">
                    <input type="text" class="detail-input price-input" value="${item.price.toFixed(2).replace('.', ',')}">
                </div>
            </div>
        </div>
        <div class="item-total">
            Valor Total: R$ ${totalValue.replace('.', ',')}
        </div>
        <button class="delete-btn">×</button>
    `;
    
    // Event listeners para os elementos dentro do card
    const checkbox = itemCard.querySelector('.item-checkbox');
    const nameInput = itemCard.querySelector('.item-name');
    const measureSelect = itemCard.querySelector('.measure-select');
    const quantityInput = itemCard.querySelector('.quantity-input');
    const priceInput = itemCard.querySelector('.price-input');
    const deleteBtn = itemCard.querySelector('.delete-btn');
    
    checkbox.addEventListener('change', () => toggleItemCompleted(item.id));
    
    nameInput.addEventListener('input', (e) => {
        e.target.value = e.target.value.toUpperCase();
        updateItem(item.id, { name: e.target.value });
    });
    
    nameInput.addEventListener('blur', (e) => {
        if (!e.target.value.trim()) {
            e.target.value = item.name;
        } else {
            updateItem(item.id, { name: e.target.value.toUpperCase() });
        }
    });
    
    measureSelect.addEventListener('change', () => {
        updateItem(item.id, { measure: measureSelect.value });
    });
    
    quantityInput.addEventListener('change', () => {
        const newQuantity = parseFloat(quantityInput.value) || 0;
        updateItem(item.id, { quantity: newQuantity });
    });
    
    priceInput.addEventListener('input', (e) => {
        // Formatação em tempo real para aceitar apenas números e uma vírgula/ponto decimal
        let value = e.target.value.replace(/[^\d,.]/g, '');
        
        // Substituir múltiplas vírgulas/pontos por apenas um
        const decimalSeparator = value.includes(',') ? ',' : '.';
        const parts = value.split(decimalSeparator);
        if (parts.length > 2) {
            value = parts[0] + decimalSeparator + parts.slice(1).join('');
        }
        
        // Limitar a 2 casas decimais
        if (parts.length === 2 && parts[1].length > 2) {
            value = parts[0] + decimalSeparator + parts[1].substring(0, 2);
        }
        
        e.target.value = value;
    });
    
    priceInput.addEventListener('blur', (e) => {
        let value = e.target.value.replace(',', '.');
        const numValue = parseFloat(value) || 0;
        e.target.value = numValue.toFixed(2).replace('.', ',');
        updateItem(item.id, { price: numValue });
        
        // Atualizar estado do checkbox baseado no preço
        const checkbox = itemCard.querySelector('.item-checkbox');
        checkbox.disabled = numValue <= 0;
    });
    
    deleteBtn.addEventListener('click', () => {
        deleteItem(item.id);
    });
    
    // Duplo clique para editar o item no modal
    itemCard.addEventListener('dblclick', () => {
        openEditModal(item);
    });
    
    return itemCard;
}

// Funções para cálculos
function calculateTotals() {
    let pendingTotal = 0;
    let completedTotal = 0;
    
    items.forEach(item => {
        const itemTotal = item.quantity * item.price;
        if (item.completed) {
            completedTotal += itemTotal;
        } else {
            pendingTotal += itemTotal;
        }
    });
    
    return {
        pending: pendingTotal,
        completed: completedTotal
    };
}

function updateTotals() {
    const totals = calculateTotals();
    pendingTotalEl.textContent = `R$ ${totals.pending.toFixed(2).replace('.', ',')}`;
    completedTotalEl.textContent = `R$ ${totals.completed.toFixed(2).replace('.', ',')}`;
}

// Funções para Local Storage
function saveItemsToStorage() {
    localStorage.setItem('shoppingList', JSON.stringify(items));
}

function loadItemsFromStorage() {
    const storedItems = localStorage.getItem('shoppingList');
    if (storedItems) {
        items = JSON.parse(storedItems);
    }
}

// Fechar modal ao clicar fora dele
window.addEventListener('click', (e) => {
    if (e.target === itemModal) {
        closeModal();
    }
});