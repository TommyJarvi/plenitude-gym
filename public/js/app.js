// Proteção de Rota Simples
if(!localStorage.getItem('plenitudeToken')) window.location.href = 'index.html';

function logout() {
    localStorage.removeItem('plenitudeToken');
    window.location.href = 'index.html';
}

// Inicializa Dashboard
document.addEventListener('DOMContentLoaded', carregarAlunos);

async function carregarAlunos() {
    const res = await fetch('/api/alunos');
    const alunos = await res.json();
    renderizarAlunos(alunos);
    atualizarDashboard(alunos);
}

function calcularStatus(dataVencimento) {
    const hoje = new Date();
    const vencimento = new Date(dataVencimento);
    const diffTempo = vencimento - hoje;
    const diffDias = Math.ceil(diffTempo / (1000 * 60 * 60 * 24));

    if (diffDias < 0) return { classe: 'status-vencido', texto: 'Vencido', dias: diffDias };
    if (diffDias <= 3) return { classe: 'status-alerta', texto: 'Vence em breve', dias: diffDias };
    return { classe: 'status-ativo', texto: 'Ativo', dias: diffDias };
}

function renderizarAlunos(alunos) {
    const lista = document.getElementById('lista-alunos');
    lista.innerHTML = '';

    alunos.forEach(aluno => {
        const status = calcularStatus(aluno.data_vencimento);
        const dataFormatada = new Date(aluno.data_vencimento).toLocaleDateString('pt-BR');
        
        // Formata link do WhatsApp
        const msg = `Olá ${aluno.nome}, sua mensalidade da Academia Plenitude está vencida. Poderia regularizar? Obrigado!`;
        const linkWpp = `https://wa.me/${aluno.telefone.replace(/\D/g, '')}?text=${encodeURIComponent(msg)}`;

        const card = document.createElement('div');
        card.className = 'student-card';
        card.innerHTML = `
            <div class="student-info">
                <img src="${aluno.foto || 'https://via.placeholder.com/60'}" class="student-photo">
                <div>
                    <h4>${aluno.nome}</h4>
                    <span class="status-badge ${status.classe}">${status.texto} (Vence: ${dataFormatada})</span>
                </div>
            </div>
            <div style="display: flex; gap: 10px;">
                ${status.dias < 0 ? `<a href="${linkWpp}" target="_blank"><button class="btn-wpp">📱 Cobrar Wpp</button></a>` : ''}
                <button class="btn-renovar" onclick="renovar(${aluno.id})">🔄 Renovar</button>
                <button class="btn-danger" onclick="excluir(${aluno.id})">🗑️</button>
            </div>
        `;
        lista.appendChild(card);
    });
}

function atualizarDashboard(alunos) {
    document.getElementById('tot-alunos').innerText = alunos.length;
    document.getElementById('tot-ativos').innerText = alunos.filter(a => calcularStatus(a.data_vencimento).dias > 0).length;
    document.getElementById('tot-vencidos').innerText = alunos.filter(a => calcularStatus(a.data_vencimento).dias <= 0).length;
}

// Cadastro e Câmera
let streamCamera = null;

async function iniciarCamera() {
    const video = document.getElementById('video-preview');
    video.style.display = 'block';
    document.getElementById('btn-capturar').style.display = 'inline-block';
    
    streamCamera = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
    video.srcObject = streamCamera;
}

function tirarFoto() {
    const video = document.getElementById('video-preview');
    const canvas = document.getElementById('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext('2d').drawImage(video, 0, 0);
    
    // Converte para Base64
    const fotoBase64 = canvas.toDataURL('image/jpeg');
    document.getElementById('foto-base64').value = fotoBase64;
    
    // Para a câmera
    streamCamera.getTracks().forEach(track => track.stop());
    video.style.display = 'none';
    document.getElementById('btn-capturar').style.display = 'none';
    alert('Foto capturada!');
}

async function cadastrarAluno() {
    const nome = document.getElementById('nome').value;
    const telefone = document.getElementById('telefone').value;
    const foto = document.getElementById('foto-base64').value;

    if(!nome || !telefone) return alert("Preencha nome e telefone!");

    await fetch('/api/alunos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nome, telefone, foto })
    });

    document.getElementById('nome').value = '';
    document.getElementById('telefone').value = '';
    document.getElementById('foto-base64').value = '';
    carregarAlunos();
}

async function renovar(id) {
    if(confirm('Renovar mensalidade por +30 dias?')) {
        await fetch(`/api/alunos/${id}/renovar`, { method: 'PUT' });
        carregarAlunos();
    }
}

async function excluir(id) {
    if(confirm('Tem certeza que deseja excluir o aluno?')) {
        await fetch(`/api/alunos/${id}`, { method: 'DELETE' });
        carregarAlunos();
    }
}

function buscarAluno() {
    const termo = document.getElementById('busca').value.toLowerCase();
    const cards = document.querySelectorAll('.student-card');
    cards.forEach(card => {
        const nome = card.querySelector('h4').innerText.toLowerCase();
        card.style.display = nome.includes(termo) ? 'flex' : 'none';
    });
}