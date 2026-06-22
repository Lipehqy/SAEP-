// Estado da aplicação
let appState = {
    currentUser: null,
    products: [],
    movements: [],
    minStockAlerts: []
};

// Elementos do DOM
const loginScreen = document.getElementById('loginScreen');
const mainScreen = document.getElementById('mainScreen');
const loginForm = document.getElementById('loginForm');
const logoutBtn = document.getElementById('logoutBtn');
const userDisplay = document.getElementById('userDisplay');

// Inicialização
document.addEventListener('DOMContentLoaded', () => {
    initializeApp();
    setupEventListeners();
    loadDataFromLocalStorage();
});

function initializeApp() {
    // Carregar dados do localStorage se existirem
    const savedData = localStorage.getItem('almoxarifadoData');
    if (savedData) {
        appState = JSON.parse(savedData);
    }
}

function setupEventListeners() {
    // Login
    loginForm.addEventListener('submit', handleLogin);
    logoutBtn.addEventListener('click', handleLogout);

    // Menu
    document.querySelectorAll('.menu-item').forEach(item => {
        item.addEventListener('click', handleMenuClick);
    });

    // Produtos
    document.getElementById('newProductBtn').addEventListener('click', showProductForm);
    document.getElementById('cancelProductBtn').addEventListener('click', hideProductForm);
    document.getElementById('productFormElement').addEventListener('submit', handleSaveProduct);
    document.getElementById('productSearch').addEventListener('input', handleProductSearch);

    // Estoque
    document.getElementById('newMovementBtn').addEventListener('click', showMovementForm);
    document.getElementById('cancelMovementBtn').addEventListener('click', hideMovementForm);
    document.getElementById('movementFormElement').addEventListener('submit', handleSaveMovement);
    document.getElementById('movementProduct').addEventListener('change', updateMovementProductInfo);
    document.getElementById('movementType').addEventListener('change', updateMovementAlert);
    document.getElementById('movementQuantity').addEventListener('input', updateMovementAlert);
    document.getElementById('stockFilter').addEventListener('change', updateStockTable);

    // Histórico
    document.getElementById('historyProductFilter').addEventListener('input', updateHistoryTable);
    document.getElementById('historyTypeFilter').addEventListener('change', updateHistoryTable);

    // Definir data atual no formulário de movimentação
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('movementDate').value = today;
}

// ==================== LOGIN ====================
function handleLogin(e) {
    e.preventDefault();
    const username = document.getElementById('username').value;
    const password = document.getElementById('password').value;

    // Validação simples (em produção, seria feita no servidor)
    if (username && password) {
        appState.currentUser = username;
        userDisplay.textContent = username;
        showScreen('main');
        updateDashboard();
        updateProductsList();
        updateStockTable();
        updateHistoryTable();
        clearLoginForm();
    } else {
        showLoginError('Usuário ou senha inválidos');
    }
}

function handleLogout() {
    appState.currentUser = null;
    showScreen('login');
    saveDataToLocalStorage();
}

function showLoginError(message) {
    const errorDiv = document.getElementById('loginError');
    errorDiv.textContent = message;
    errorDiv.classList.add('show');
    setTimeout(() => {
        errorDiv.classList.remove('show');
    }, 3000);
}

function clearLoginForm() {
    document.getElementById('username').value = '';
    document.getElementById('password').value = '';
}

// ================== NAVEGAÇÃO ====================
function showScreen(screenName) {
    if (screenName === 'login') {
        loginScreen.classList.add('active');
        mainScreen.classList.remove('active');
    } else {
        loginScreen.classList.remove('active');
        mainScreen.classList.add('active');
    }
}

function handleMenuClick(e) {
    const screenName = e.target.dataset.screen;
    
    // Atualizar menu ativo
    document.querySelectorAll('.menu-item').forEach(item => {
        item.classList.remove('active');
    });
    e.target.classList.add('active');

    // Mostrar página correspondente
    document.querySelectorAll('.page').forEach(page => {
        page.classList.remove('active');
    });
    document.getElementById(screenName).classList.add('active');

    // Atualizar dados da página
    if (screenName === 'dashboard') {
        updateDashboard();
    } else if (screenName === 'products') {
        updateProductsList();
    } else if (screenName === 'stock') {
        updateStockTable();
    } else if (screenName === 'history') {
        updateHistoryTable();
    }
}

// ==================== DASHBOARD ====================
function updateDashboard() {
    document.getElementById('totalProducts').textContent = appState.products.length;
    
    const alertCount = appState.products.filter(p => p.currentStock < p.minStock).length;
    document.getElementById('alertProducts').textContent = alertCount;

    const today = new Date().toISOString().split('T')[0];
    const todayMovements = appState.movements.filter(m => m.date === today).length;
    document.getElementById('todayMovements').textContent = todayMovements;
}

// ==================== PRODUTOS ====================
function showProductForm() {
    document.getElementById('productForm').classList.remove('hidden');
    document.getElementById('formTitle').textContent = 'Novo Produto';
    document.getElementById('productFormElement').reset();
    document.getElementById('productFormElement').dataset.editId = '';
}

function hideProductForm() {
    document.getElementById('productForm').classList.add('hidden');
    document.getElementById('productFormElement').reset();
}

function handleSaveProduct(e) {
    e.preventDefault();
    
    const editId = document.getElementById('productFormElement').dataset.editId;
    const product = {
        id: editId || Date.now().toString(),
        name: document.getElementById('productName').value,
        code: document.getElementById('productCode').value,
        category: document.getElementById('productCategory').value,
        unit: document.getElementById('productUnit').value,
        minStock: parseInt(document.getElementById('productMinStock').value),
        currentStock: parseInt(document.getElementById('productCurrentStock').value),
        createdAt: editId ? getProductById(editId).createdAt : new Date().toISOString()
    };

    if (editId) {
        const index = appState.products.findIndex(p => p.id === editId);
        appState.products[index] = product;
    } else {
        appState.products.push(product);
    }

    saveDataToLocalStorage();
    updateProductsList();
    updateMovementProductSelect();
    hideProductForm();
}

function getProductById(id) {
    return appState.products.find(p => p.id === id);
}

function editProduct(id) {
    const product = getProductById(id);
    if (product) {
        document.getElementById('productName').value = product.name;
        document.getElementById('productCode').value = product.code;
        document.getElementById('productCategory').value = product.category;
        document.getElementById('productUnit').value = product.unit;
        document.getElementById('productMinStock').value = product.minStock;
        document.getElementById('productCurrentStock').value = product.currentStock;
        document.getElementById('productFormElement').dataset.editId = id;
        document.getElementById('formTitle').textContent = 'Editar Produto';
        document.getElementById('productForm').classList.remove('hidden');
    }
}

function deleteProduct(id) {
    if (confirm('Tem certeza que deseja deletar este produto?')) {
        appState.products = appState.products.filter(p => p.id !== id);
        saveDataToLocalStorage();
        updateProductsList();
        updateMovementProductSelect();
    }
}

function handleProductSearch(e) {
    const searchTerm = e.target.value.toLowerCase();
    const filteredProducts = appState.products.filter(p => 
        p.name.toLowerCase().includes(searchTerm) || 
        p.code.toLowerCase().includes(searchTerm)
    );
    renderProductsTable(filteredProducts);
}

function updateProductsList() {
    renderProductsTable(appState.products);
}

function renderProductsTable(products) {
    const tbody = document.getElementById('productsBody');
    const emptyState = document.getElementById('emptyProducts');

    if (products.length === 0) {
        tbody.innerHTML = '';
        emptyState.style.display = 'block';
        return;
    }

    emptyState.style.display = 'none';
    tbody.innerHTML = products.map(product => {
        const status = product.currentStock < product.minStock ? 'alert' : 'normal';
        const statusText = status === 'alert' ? 'Em Alerta' : 'Normal';
        return `
            <tr>
                <td>${product.code}</td>
                <td>${product.name}</td>
                <td>${product.category}</td>
                <td>${product.currentStock} ${product.unit}</td>
                <td>${product.minStock} ${product.unit}</td>
                <td><span class="status-badge status-${status}">${statusText}</span></td>
                <td>
                    <div class="action-buttons">
                        <button class="btn btn-edit btn-small" onclick="editProduct('${product.id}')">Editar</button>
                        <button class="btn btn-delete btn-small" onclick="deleteProduct('${product.id}')">Deletar</button>
                    </div>
                </td>
            </tr>
        `;
    }).join('');
}

// ==================== ESTOQUE ====================
function showMovementForm() {
    document.getElementById('movementForm').classList.remove('hidden');
    document.getElementById('movementFormElement').reset();
    updateMovementProductSelect();
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('movementDate').value = today;
}

function hideMovementForm() {
    document.getElementById('movementForm').classList.add('hidden');
    document.getElementById('movementFormElement').reset();
}

function updateMovementProductSelect() {
    const select = document.getElementById('movementProduct');
    select.innerHTML = '<option value="">Selecione um produto</option>' + 
        appState.products.map(p => `<option value="${p.id}">${p.name} (${p.code})</option>`).join('');
}

function updateMovementProductInfo() {
    updateMovementAlert();
}

function updateMovementAlert() {
    const alertDiv = document.getElementById('movementAlert');
    const productId = document.getElementById('movementProduct').value;
    const type = document.getElementById('movementType').value;
    const quantity = parseInt(document.getElementById('movementQuantity').value) || 0;

    if (!productId || !type) {
        alertDiv.classList.add('hidden');
        return;
    }

    const product = getProductById(productId);
    if (!product) return;

    if (type === 'saida') {
        const newStock = product.currentStock - quantity;
        if (newStock < product.minStock) {
            alertDiv.textContent = `⚠️ Atenção: Após esta saída, o estoque será ${newStock} ${product.unit}, abaixo do mínimo (${product.minStock} ${product.unit})`;
            alertDiv.className = 'alert alert-warning';
        } else {
            alertDiv.classList.add('hidden');
        }
    } else {
        alertDiv.classList.add('hidden');
    }
}

function handleSaveMovement(e) {
    e.preventDefault();
    
    const productId = document.getElementById('movementProduct').value;
    const type = document.getElementById('movementType').value;
    const quantity = parseInt(document.getElementById('movementQuantity').value);
    const date = document.getElementById('movementDate').value;
    const observation = document.getElementById('movementObservation').value;

    const product = getProductById(productId);
    if (!product) return;

    // Atualizar estoque do produto
    if (type === 'entrada') {
        product.currentStock += quantity;
    } else {
        product.currentStock -= quantity;
    }

    // Registrar movimentação
    const movement = {
        id: Date.now().toString(),
        productId: productId,
        productName: product.name,
        type: type,
        quantity: quantity,
        date: date,
        observation: observation,
        user: appState.currentUser,
        timestamp: new Date().toISOString()
    };

    appState.movements.push(movement);
    saveDataToLocalStorage();
    updateStockTable();
    updateHistoryTable();
    updateDashboard();
    hideMovementForm();
}

function updateStockTable() {
    const filter = document.getElementById('stockFilter').value;
    let filteredProducts = appState.products;

    if (filter === 'alert') {
        filteredProducts = appState.products.filter(p => p.currentStock < p.minStock);
    } else if (filter === 'normal') {
        filteredProducts = appState.products.filter(p => p.currentStock >= p.minStock);
    }

    filteredProducts.sort((a, b) => a.name.localeCompare(b.name));

    const tbody = document.getElementById('stockBody');
    const emptyState = document.getElementById('emptyStock');

    if (filteredProducts.length === 0) {
        tbody.innerHTML = '';
        emptyState.style.display = 'block';
        return;
    }

    emptyState.style.display = 'none';
    tbody.innerHTML = filteredProducts.map(product => {
        const status = product.currentStock < product.minStock ? 'alert' : 'normal';
        const statusText = status === 'alert' ? 'Em Alerta' : 'Normal';
        
        const lastMovement = appState.movements
            .filter(m => m.productId === product.id)
            .sort((a, b) => new Date(b.date) - new Date(a.date))[0];
        
        const lastDate = lastMovement ? new Date(lastMovement.date).toLocaleDateString('pt-BR') : 'Sem movimentação';

        return `
            <tr>
                <td>${product.name}</td>
                <td>${product.currentStock} ${product.unit}</td>
                <td>${product.minStock} ${product.unit}</td>
                <td><span class="status-badge status-${status}">${statusText}</span></td>
                <td>${lastDate}</td>
            </tr>
        `;
    }).join('');
}

// ==================== HISTÓRICO ====================
function updateHistoryTable() {
    const productFilter = document.getElementById('historyProductFilter').value.toLowerCase();
    const typeFilter = document.getElementById('historyTypeFilter').value;

    let filteredMovements = appState.movements.filter(m => {
        const productMatch = m.productName.toLowerCase().includes(productFilter);
        const typeMatch = !typeFilter || m.type === typeFilter;
        return productMatch && typeMatch;
    });

    filteredMovements.sort((a, b) => new Date(b.date) - new Date(a.date));

    const tbody = document.getElementById('historyBody');
    const emptyState = document.getElementById('emptyHistory');

    if (filteredMovements.length === 0) {
        tbody.innerHTML = '';
        emptyState.style.display = 'block';
        return;
    }

    emptyState.style.display = 'none';
    tbody.innerHTML = filteredMovements.map(movement => {
        const date = new Date(movement.date).toLocaleDateString('pt-BR');
        const typeText = movement.type === 'entrada' ? 'Entrada' : 'Saída';
        const typeClass = movement.type === 'entrada' ? 'status-normal' : 'status-alert';
        
        return `
            <tr>
                <td>${date}</td>
                <td>${movement.productName}</td>
                <td><span class="status-badge ${typeClass}">${typeText}</span></td>
                <td>${movement.quantity}</td>
                <td>${movement.user}</td>
                <td>${movement.observation || '-'}</td>
            </tr>
        `;
    }).join('');
}

// ==================== ARMAZENAMENTO ====================
function saveDataToLocalStorage() {
    localStorage.setItem('almoxarifadoData', JSON.stringify(appState));
}

function loadDataFromLocalStorage() {
    const savedData = localStorage.getItem('almoxarifadoData');
    if (savedData) {
        appState = JSON.parse(savedData);
    }
}
