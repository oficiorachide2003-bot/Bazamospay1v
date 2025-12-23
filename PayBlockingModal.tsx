
import React, { useState, useEffect, useMemo } from 'react';
import { Logo } from '../constants';

interface PayBlockingModalProps {
  onOptionSelect: (option: 'LOGIN' | 'REGISTER' | 'LOOK' | 'CLOSE' | 'CREATE_OTHER' | 'LOGIN_OTHER' | 'DELETE_START' | 'DELETE_CANCEL') => void;
  persuasionMode?: boolean;
  isWelcome?: boolean;
  isLogout?: boolean;
  isDeleteConfirm?: boolean;
  welcomeType?: 'LOGIN' | 'REGISTER';
  userName?: string;
  timeOffline?: string;
  notificationsCount?: number;
  messagesCount?: number;
  onDeleteValidate?: (phone: string, pass: string) => void;
  deleteError?: string;
}

export const PayBlockingModal: React.FC<PayBlockingModalProps> = ({ 
  onOptionSelect, 
  persuasionMode = false,
  isWelcome = false,
  isLogout = false,
  isDeleteConfirm = false,
  welcomeType,
  userName = "",
  timeOffline = "",
  notificationsCount = 0,
  messagesCount = 0,
  onDeleteValidate,
  deleteError
}) => {
  const [displayedText, setDisplayedText] = useState<string[]>([]);
  const [currentMessageIndex, setCurrentMessageIndex] = useState(0);
  const [currentCharIndex, setCurrentCharIndex] = useState(0);
  const [showButtons, setShowButtons] = useState(false);
  
  const [delPhone, setDelPhone] = useState('');
  const [delPass, setDelPass] = useState('');

  const firstName = useMemo(() => userName.split(' ')[0], [userName]);

  const initialMessages = [
    "Bem-vindo ao Protocolo Bazamos Pay.",
    "Para garantir a integridade da sua sessão,",
    "solicitamos a validação de acesso."
  ];

  const persuasionMessages = [
    "Acesso restrito detectado.",
    "Para interagir com o inventário VIP,",
    "é mandatório possuir uma conta ativa."
  ];

  const welcomeRegisterMessages = [
    "Protocolo de Registro Concluído.",
    `Bem-vindo ao Ecossistema Pay, ${userName.toUpperCase()}.`,
    "A sua conta está agora sob proteção de nível bancário."
  ];

  const welcomeLoginMessages = [
    `Sessão Restabelecida, ${userName.toUpperCase()}.`,
    `Período de inatividade detectado: ${timeOffline}.`,
    messagesCount > 0 ? `Existem ${messagesCount} comunicações pendentes no inbox.` : null,
    notificationsCount > 0 ? `Existem ${notificationsCount} alertas de sistema não lidos.` : null,
    (messagesCount === 0 && notificationsCount === 0) ? "Nenhuma pendência crítica detectada no seu perfil." : null,
    "O Pay permanece à sua disposição para suporte imediato."
  ].filter(Boolean) as string[];

  const logoutMessages = [
    `${firstName}, você encerrou a sessão ativa.`,
    "Qual o próximo procedimento de segurança desejado?"
  ];

  const deleteConfirmMessages = [
    `Alerta Crítico, ${firstName}.`,
    "A eliminação de dados é um processo irreversível no servidor.",
    `Para confirmar a exclusão da conta de ${userName}, valide suas credenciais.`
  ];

  const targetMessages = useMemo(() => {
    if (isDeleteConfirm) return deleteConfirmMessages;
    if (isLogout) return logoutMessages;
    if (isWelcome) return welcomeType === 'REGISTER' ? welcomeRegisterMessages : welcomeLoginMessages;
    return persuasionMode ? persuasionMessages : initialMessages;
  }, [isWelcome, isLogout, isDeleteConfirm, welcomeType, persuasionMode, userName, timeOffline, messagesCount, notificationsCount, firstName]);

  useEffect(() => {
    setDisplayedText(new Array(targetMessages.length).fill(""));
    setCurrentMessageIndex(0);
    setCurrentCharIndex(0);
    setShowButtons(false);
    
    if (!isWelcome) {
      document.body.classList.add('no-scroll');
    }
    return () => document.body.classList.remove('no-scroll');
  }, [isWelcome, isLogout, isDeleteConfirm, targetMessages]);

  useEffect(() => {
    if (currentMessageIndex < targetMessages.length) {
      if (currentCharIndex < targetMessages[currentMessageIndex].length) {
        const speed = isLogout ? 70 : 40;
        const timer = setTimeout(() => {
          setDisplayedText(prev => {
            const updated = [...prev];
            updated[currentMessageIndex] = targetMessages[currentMessageIndex].substring(0, currentCharIndex + 1);
            return updated;
          });
          setCurrentCharIndex(prev => prev + 1);
        }, speed);
        return () => clearTimeout(timer);
      } else {
        const nextMsgTimer = setTimeout(() => {
          setCurrentMessageIndex(prev => prev + 1);
          setCurrentCharIndex(0);
        }, 500);
        return () => clearTimeout(nextMsgTimer);
      }
    } else {
      setShowButtons(true);
    }
  }, [currentMessageIndex, currentCharIndex, targetMessages, isLogout]);

  return (
    <div className="fixed inset-0 z-[10000] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-fadeIn">
      <div 
        className={`${isLogout ? 'gold-shimmer-bg' : 'bg-white'} w-full max-w-[480px] rounded-[2rem] shadow-[0_40px_80px_-15px_rgba(0,0,0,0.6)] overflow-hidden border border-slate-200 flex flex-col relative`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="pt-12 flex justify-center">
          <div className="w-[100px] md:w-[140px] aspect-square rounded-3xl bg-white shadow-2xl flex items-center justify-center border-4 border-white overflow-hidden transition-transform duration-700">
             <div className="scale-75 transform">
                <Logo />
             </div>
          </div>
        </div>

        <div className="p-10 md:p-14 space-y-4 text-center min-h-[160px]">
          {(isLogout || isDeleteConfirm) && (
            <h2 className={`font-pay-serif text-2xl font-black mb-6 ${isDeleteConfirm ? 'text-red-700' : 'text-slate-900'}`}>
              {isDeleteConfirm ? 'VALIDAÇÃO DE EXCLUSÃO' : 'Pay Consciência Ativa'}
            </h2>
          )}

          {displayedText.map((text, idx) => (
            <p key={idx} className={`${idx === 0 && !isWelcome ? 'font-pay-serif text-2xl text-slate-900 font-bold mb-4' : 'font-pay-sans text-base text-slate-600 font-medium'}`}>
              {text}
              {idx === currentMessageIndex && currentCharIndex < targetMessages[idx].length && (
                <span className="inline-block w-1.5 h-5 bg-green-700 ml-1 animate-pulse"></span>
              )}
            </p>
          ))}
        </div>

        {isLogout && showButtons && (
          <div className="p-10 pt-0 flex flex-col gap-4 animate-fadeIn">
            <button 
              onClick={() => onOptionSelect('CREATE_OTHER')}
              className="w-full bg-emerald-100 text-emerald-900 font-black py-6 rounded-2xl uppercase tracking-widest text-[10px] shadow-sm hover:bg-emerald-200 transition-all flex items-center justify-center gap-4 active:scale-95"
            >
              <i className="fa-solid fa-user-plus text-lg"></i> Criar Nova Conta
            </button>
            <button 
              onClick={() => onOptionSelect('LOGIN_OTHER')}
              className="w-full bg-blue-100 text-blue-900 font-black py-6 rounded-2xl uppercase tracking-widest text-[10px] shadow-sm hover:bg-blue-200 transition-all flex items-center justify-center gap-4 active:scale-95"
            >
              <i className="fa-solid fa-right-to-bracket text-lg"></i> Aceder Outro Canal
            </button>
            <button 
              onClick={() => onOptionSelect('DELETE_START')}
              className="w-full bg-red-900 text-white font-black py-6 rounded-2xl uppercase tracking-widest text-[10px] shadow-lg hover:bg-black transition-all flex items-center justify-center gap-4 active:scale-95"
            >
              <i className="fa-solid fa-trash-can text-lg"></i> Eliminar Conta Permanente
            </button>
          </div>
        )}

        {isDeleteConfirm && showButtons && (
          <div className="p-10 pt-0 space-y-5 animate-fadeIn">
            <input 
              type="tel" 
              value={delPhone} 
              onChange={e => setDelPhone(e.target.value)}
              placeholder="Número de Telemóvel (+258)"
              className="w-full p-6 rounded-2xl bg-slate-50 border-2 border-slate-100 font-black text-black outline-none focus:border-red-600 transition"
            />
            <input 
              type="password" 
              value={delPass} 
              onChange={e => setDelPass(e.target.value)}
              placeholder="Senha de Acesso"
              className="w-full p-6 rounded-2xl bg-slate-50 border-2 border-slate-100 font-black text-black outline-none focus:border-red-600 transition"
            />
            {deleteError && <p className="text-[10px] font-black text-red-600 text-center uppercase tracking-tight">{deleteError}</p>}
            <div className="flex flex-col gap-4 pt-4">
               <button 
                 disabled={!delPhone || !delPass}
                 onClick={() => onDeleteValidate?.(delPhone, delPass)}
                 className={`w-full py-7 rounded-2xl font-black uppercase tracking-widest text-[11px] shadow-xl transition-all ${(!delPhone || !delPass) ? 'bg-slate-200 text-slate-400 cursor-not-allowed' : 'bg-red-700 text-white hover:bg-black active:scale-95'}`}
               >
                 Eliminar Definitivamente
               </button>
               <button 
                 onClick={() => onOptionSelect('DELETE_CANCEL')}
                 className="w-full bg-white text-slate-400 font-black py-5 rounded-2xl uppercase tracking-widest text-[11px] border border-slate-200 hover:bg-slate-50 transition"
               >
                 Cancelar Procedimento
               </button>
            </div>
          </div>
        )}

        {!isWelcome && !isLogout && !isDeleteConfirm && (
          <div className="p-10 pt-0 flex flex-col gap-4">
            <button onClick={() => onOptionSelect('LOGIN')} className="w-full bg-green-700 text-white font-black py-6 rounded-2xl uppercase tracking-widest text-[10px] shadow-lg hover:bg-black transition-all">Aceder Perfil</button>
            <button onClick={() => onOptionSelect('REGISTER')} className="w-full bg-slate-900 text-white font-black py-6 rounded-2xl uppercase tracking-widest text-[10px] shadow-lg hover:bg-green-700 transition-all">Criar Perfil Oficial</button>
            <button onClick={() => onOptionSelect('LOOK')} className="w-full bg-white border border-slate-200 text-slate-400 font-black py-5 rounded-2xl uppercase tracking-widest text-[10px] hover:bg-slate-50 transition-all">Observação Externa</button>
          </div>
        )}

        <div className="pb-8 text-center">
          <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">
            {isLogout ? 'Canal de suporte ativo para assistência de segurança.' : 'Protocolo Bazamos Pay • v3.8.0-Production'}
          </p>
        </div>
      </div>
    </div>
  );
};
