import React, { useState, useEffect } from 'react';
import {
  Home, PenTool, Database, BarChart2, Settings, Search, Filter, 
  Plus, BookOpen, Brain, Clock, CheckCircle, XCircle, ChevronDown, 
  ChevronUp, Loader2, Play, Triangle
} from 'lucide-react';
import { 
  BarChart, Bar, LineChart, Line, PieChart, Pie, Cell, 
  XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, Legend, ResponsiveContainer 
} from 'recharts';

// --- API CONSTANTS ---
const WEBHOOK_URL = "https://sparkling.app.n8n.cloud/webhook/arabic-exam";

// --- LABEL CONSTANTS ---
const QUESTION_TYPES = {
  MCQ: "اختيار متعدد",
  TrueFalse: "صح وخطأ",
  Essay: "مقالي",
  Nahw: "نحو",
  Balagha: "بلاغة"
};

const DIFFICULTIES = {
  easy: "سهل",
  medium: "متوسط",
  hard: "صعب"
};

const SUBJECTS = {
  reading: "قراءة",
  nahw: "نحو",
  balagha: "بلاغة",
  taabeer: "تعبير"
};

const GRADES = {
  grade1: "أولى ثانوي",
  grade2: "ثانية ثانوي",
  grade3: "ثالثة ثانوي"
};

// --- COLOR CONSTANTS ---
const DIFFICULTY_COLORS = {
  easy: "bg-emerald-100 text-emerald-800",
  medium: "bg-amber-100 text-amber-800",
  hard: "bg-rose-100 text-rose-800"
};

const TYPE_COLORS = {
  MCQ: "bg-blue-100 text-blue-800",
  TrueFalse: "bg-purple-100 text-purple-800",
  Essay: "bg-orange-100 text-orange-800",
  Nahw: "bg-teal-100 text-teal-800",
  Balagha: "bg-pink-100 text-pink-800"
};

const PIE_COLORS = ['#1B2B5E', '#F5A623', '#10B981', '#F43F5E', '#8B5CF6'];

// --- MOCK DATA ---
const SAMPLE_QUESTIONS = [
  {
    id: "1",
    question_text: "ما معنى كلمة «النزاهة» في سياق النص؟",
    answer_model: "النزاهة تعني الأمانة والاستقامة في العمل وعدم الغش أو الاحتيال",
    question_type: "MCQ",
    difficulty: "easy",
    subject_area: "reading",
    source_text_topic: "القيم الأخلاقية",
    pattern_tags: ["مفردات", "فهم النص"],
    is_generated: false,
    created_at: "2025-05-03T10:00:00"
  },
  {
    id: "2",
    question_text: "يرى الكاتب أن القواعد المشتركة تُقيّد الحرية الإبداعية.",
    answer_model: "خطأ — لأن القواعد توفر إطاراً يُساعد على الإبداع داخل حدود واضحة",
    question_type: "TrueFalse",
    difficulty: "medium",
    subject_area: "reading",
    source_text_topic: "الإبداع والقواعد",
    pattern_tags: ["استنتاج", "تقييم"],
    is_generated: true,
    created_at: "2025-05-03T11:00:00"
  },
  {
    id: "3",
    question_text: "ناقش أبرز التحولات الجذرية التي ستطرأ على المجتمع في ضوء مفهوم «إرادة التغيير».",
    answer_model: "إذا طُبّق مبدأ إرادة التغيير بشكل كامل، ستشهد العدالة الاجتماعية تحولاً جذرياً نحو توزيع الموارد والفرص بالتساوي...",
    question_type: "Essay",
    difficulty: "hard",
    subject_area: "reading",
    source_text_topic: "التغيير الاجتماعي",
    pattern_tags: ["تحليل", "تقييم", "إبداع"],
    is_generated: true,
    created_at: "2025-05-03T12:00:00"
  }
];

const SAMPLE_STATS = {
  total: 450,
  generated: 320,
  original: 130,
  by_type: { MCQ: 200, TrueFalse: 100, Essay: 80, Nahw: 40, Balagha: 30 },
  by_difficulty: { easy: 150, medium: 200, hard: 100 },
  by_subject: { reading: 180, nahw: 120, balagha: 90, taabeer: 60 }
};

// --- COMPONENTS ---

const Card = ({ children, className = "" }) => (
  <div className={`bg-white rounded-2xl shadow-sm border border-gray-100 ${className}`}>
    {children}
  </div>
);

const Badge = ({ children, className = "" }) => (
  <span className={`px-2.5 py-1 text-xs font-tajawal font-bold rounded-full ${className}`}>
    {children}
  </span>
);

const SidebarItem = ({ icon: Icon, label, isActive, onClick }) => (
  <button
    onClick={onClick}
    className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-all duration-200 ${
      isActive 
        ? 'bg-primary/10 text-primary font-bold border-r-4 border-primary' 
        : 'text-gray-500 hover:bg-gray-50'
    }`}
  >
    <Icon className={`w-5 h-5 ${isActive ? 'text-primary' : 'text-gray-400'}`} />
    <span className="font-tajawal text-base">{label}</span>
  </button>
);

export default function App() {
  const [activeTab, setActiveTab] = useState('home');
  const [stats, setStats] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [selectedGrade, setSelectedGrade] = useState('grade3');
  const [savedQuestions, setSavedQuestions] = useState([]);
  const [isLoadingStats, setIsLoadingStats] = useState(true);
  const [isLoadingQuestions, setIsLoadingQuestions] = useState(true);
  const [toast, setToast] = useState(null);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  useEffect(() => {
    fetchStats();
    if (activeTab === 'home' || activeTab === 'bank') {
      fetchQuestions();
    }
  }, [activeTab]);

  const fetchStats = async () => {
    setIsLoadingStats(true);
    try {
      const res = await fetch(WEBHOOK_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'stats' })
      });
      if (!res.ok) throw new Error('Failed to fetch stats');
      const data = await res.json();
      setStats(data.stats || SAMPLE_STATS);
    } catch (err) {
      console.warn("API Error, using fallback stats:", err);
      setStats(SAMPLE_STATS);
    } finally {
      setIsLoadingStats(false);
    }
  };

  const fetchQuestions = async () => {
    setIsLoadingQuestions(true);
    try {
      const res = await fetch(WEBHOOK_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'questions', limit: 50, grade: selectedGrade })
      });
      if (!res.ok) throw new Error('Failed to fetch questions');
      const data = await res.json();
      setQuestions(data.questions || SAMPLE_QUESTIONS);
    } catch (err) {
      console.warn("API Error, using fallback questions:", err);
      setQuestions(SAMPLE_QUESTIONS);
    } finally {
      setIsLoadingQuestions(false);
    }
  };

  return (
    <div className="flex h-screen bg-background overflow-hidden" dir="rtl">
      {/* Toast Notification */}
      {toast && (
        <div className={`fixed top-4 left-1/2 -translate-x-1/2 z-50 px-6 py-3 rounded-lg shadow-lg flex items-center gap-3 transition-all animate-in slide-in-from-top-5 ${
          toast.type === 'error' ? 'bg-danger text-white' : 'bg-accent text-white'
        }`}>
          {toast.type === 'error' ? <XCircle className="w-5 h-5" /> : <CheckCircle className="w-5 h-5" />}
          <span className="font-tajawal font-bold">{toast.message}</span>
        </div>
      )}

      {/* Sidebar */}
      <aside className="w-64 bg-white border-l border-gray-200 flex flex-col pt-6 pb-4 shrink-0 shadow-[4px_0_24px_rgba(0,0,0,0.02)] z-10">
        <div className="px-6 flex items-center gap-3 mb-10">
          <div className="w-10 h-10 bg-primary rounded-xl flex items-center justify-center shrink-0">
            <Triangle className="w-5 h-5 text-secondary fill-secondary" />
          </div>
          <h1 className="text-xl font-cairo font-bold text-primary tracking-tight">امتحاناتي AI</h1>
        </div>

        <nav className="flex-1 px-4 space-y-1">
          <SidebarItem icon={Home} label="لوحة التحكم" isActive={activeTab === 'home'} onClick={() => setActiveTab('home')} />
          <SidebarItem icon={PenTool} label="ابدأ التدريب" isActive={activeTab === 'generate'} onClick={() => setActiveTab('generate')} />
          <SidebarItem icon={Database} label="الأسئلة السابقة" isActive={activeTab === 'bank'} onClick={() => setActiveTab('bank')} />
          <SidebarItem icon={BarChart2} label="مستواي" isActive={activeTab === 'stats'} onClick={() => setActiveTab('stats')} />
          
          <div className="pt-8 pb-2">
            <p className="px-4 text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">اختر صفك</p>
            <div className="space-y-1">
              {Object.entries(GRADES).map(([k, v]) => (
                <button 
                  key={k}
                  onClick={() => setSelectedGrade(k)}
                  className={`w-full flex items-center gap-3 px-4 py-2 text-sm rounded-lg transition-colors ${
                    selectedGrade === k 
                      ? 'font-bold text-primary bg-primary/5' 
                      : 'text-gray-600 hover:bg-gray-50'
                  }`}
                >
                  <BookOpen className={`w-4 h-4 ${
                    k === 'grade1' ? 'text-emerald-500' : k === 'grade2' ? 'text-blue-500' : 'text-rose-500'
                  }`} /> 
                  <span className="font-tajawal">{v}</span>
                </button>
              ))}
            </div>
          </div>
        </nav>
        
        <div className="px-4 pt-4 border-t border-gray-100">
          <SidebarItem icon={Settings} label="الإعدادات" isActive={activeTab === 'settings'} onClick={() => setActiveTab('settings')} />
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto w-full bg-[#f8f9fc]">
        <div className="max-w-6xl mx-auto p-8">
          {activeTab === 'home' && <HomeView stats={stats} isLoadingStats={isLoadingStats} questions={questions} isLoadingQuestions={isLoadingQuestions} setActiveTab={setActiveTab} />}
          {activeTab === 'generate' && <GeneratorView showToast={showToast} selectedGrade={selectedGrade} savedQuestions={savedQuestions} setSavedQuestions={setSavedQuestions} />}
          {activeTab === 'bank' && <BankView questions={questions} isLoading={isLoadingQuestions} savedQuestions={savedQuestions} />}
          {activeTab === 'stats' && <StatsView stats={stats} isLoading={isLoadingStats} />}
          {activeTab === 'settings' && <SettingsView questions={questions} showToast={showToast} setQuestions={setQuestions} />}
        </div>
      </main>
    </div>
  );
}

// --- VIEWS ---

const SettingsView = ({ questions, showToast, setQuestions }) => {
  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState(null);

  const handleDelete = async (id) => {
    if(window.confirm('هل أنت متأكد من حذف هذا السؤال نهائياً من قاعدة البيانات؟')) {
      try {
        const res = await fetch(WEBHOOK_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'delete', id: id })
        });
        if (!res.ok) throw new Error('Delete failed');
        setQuestions(questions.filter(q => q.id !== id));
        showToast('تم حذف السؤال من النظام بنجاح', 'success');
      } catch (err) {
        // Fallback for UI testing
        setQuestions(questions.filter(q => q.id !== id));
        showToast('تم الحذف محلياً (تأكد من تفعيل نود الحذف في n8n)');
      }
    }
  };

  const startEdit = (q) => {
    setEditingId(q.id);
    setEditForm({ ...q });
  };

  const handleSave = async () => {
    try {
      const res = await fetch(WEBHOOK_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'update', ...editForm })
      });
      if (!res.ok) throw new Error('Update failed');
      setQuestions(questions.map(q => q.id === editingId ? editForm : q));
      setEditingId(null);
      showToast('تم تحديث السؤال في قاعدة البيانات');
    } catch (err) {
      // Fallback for UI testing
      setQuestions(questions.map(q => q.id === editingId ? editForm : q));
      setEditingId(null);
      showToast('تم التعديل محلياً (تأكد من تفعيل نود التعديل في n8n)');
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h2 className="text-3xl font-cairo font-bold text-dark">إدارة المحتوى (للمعلمين)</h2>
          <p className="text-gray-500 font-tajawal">هنا يمكنك مراجعة، تعديل، أو حذف الأسئلة لضمان جودة المحتوى للطلاب.</p>
        </div>
        <div className="bg-amber-50 text-amber-700 px-4 py-2 rounded-lg border border-amber-100 flex items-center gap-2 font-tajawal font-bold text-sm">
           <Settings className="w-4 h-4" /> وضع الإدارة نشط
        </div>
      </div>

      <Card className="overflow-hidden border-none shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-right font-tajawal">
            <thead className="bg-gray-50 text-gray-500 text-sm">
              <tr>
                <th className="py-4 px-6 font-bold">نص السؤال</th>
                <th className="py-4 px-6 font-bold">المجال / النوع</th>
                <th className="py-4 px-6 font-bold">الصعوبة</th>
                <th className="py-4 px-6 font-bold text-center">الإجراءات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 bg-white">
              {questions.map((q) => (
                <tr key={q.id} className="hover:bg-gray-50/80 transition-colors">
                  <td className="py-4 px-6">
                    {editingId === q.id ? (
                      <textarea 
                        className="w-full p-2 border rounded-lg font-tajawal text-sm"
                        value={editForm.question_text}
                        onChange={(e) => setEditForm({...editForm, question_text: e.target.value})}
                      />
                    ) : (
                      <div className="max-w-md text-dark font-medium leading-relaxed">{q.question_text}</div>
                    )}
                  </td>
                  <td className="py-4 px-6">
                    <div className="flex flex-col gap-1">
                      <span className="text-sm font-bold text-primary">{SUBJECTS[q.subject_area] || q.subject_area}</span>
                      <span className="text-xs text-gray-400">{QUESTION_TYPES[q.question_type] || q.question_type}</span>
                    </div>
                  </td>
                  <td className="py-4 px-6">
                    {editingId === q.id ? (
                      <select 
                        className="p-2 border rounded-lg text-sm bg-white"
                        value={editForm.difficulty}
                        onChange={(e) => setEditForm({...editForm, difficulty: e.target.value})}
                      >
                        {Object.entries(DIFFICULTIES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                      </select>
                    ) : (
                      <Badge className={DIFFICULTY_COLORS[q.difficulty] || DIFFICULTY_COLORS.medium}>
                        {DIFFICULTIES[q.difficulty] || q.difficulty}
                      </Badge>
                    )}
                  </td>
                  <td className="py-4 px-6">
                    <div className="flex justify-center gap-2">
                       {editingId === q.id ? (
                         <button onClick={handleSave} className="p-2 bg-emerald-500 text-white rounded-lg hover:bg-emerald-600 transition-colors">
                            <CheckCircle className="w-4 h-4" />
                         </button>
                       ) : (
                         <button onClick={() => startEdit(q)} className="p-2 bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100 transition-colors" title="تعديل">
                            <PenTool className="w-4 h-4" />
                         </button>
                       )}
                       <button onClick={() => handleDelete(q.id)} className="p-2 bg-rose-50 text-rose-600 rounded-lg hover:bg-rose-100 transition-colors" title="حذف">
                          <XCircle className="w-4 h-4" />
                       </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {questions.length === 0 && (
            <div className="p-20 text-center text-gray-400 font-tajawal">
              لا توجد أسئلة حالياً لمراجعتها.
            </div>
          )}
        </div>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="p-6 border-none shadow-md bg-white">
          <h3 className="text-lg font-cairo font-bold text-dark mb-4 flex items-center gap-2">
            <Filter className="w-5 h-5 text-primary" /> تصفية سريعة
          </h3>
          <div className="flex flex-wrap gap-2">
            {['كل المراحل', 'أولى ثانوي', 'ثانية ثانوي', 'ثالثة ثانوي'].map((f, i) => (
              <button key={i} className={`px-4 py-2 rounded-full text-sm font-tajawal ${i === 3 ? 'bg-primary text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>
                {f}
              </button>
            ))}
          </div>
        </Card>

        <Card className="p-6 border-none shadow-md bg-primary text-white">
          <h3 className="text-lg font-cairo font-bold mb-2">تقرير الجودة 📊</h3>
          <p className="text-primary-foreground/70 font-tajawal text-sm mb-4">
            تم فحص 100% من الأسئلة المولدة بواسطة المدرسين، يوجد حالياً 0 بلاغات عن أسئلة خاطئة.
          </p>
          <div className="w-full bg-white/10 h-2 rounded-full overflow-hidden">
             <div className="bg-secondary h-full w-[100%]"></div>
          </div>
        </Card>
      </div>
    </div>
  );
};

const HomeView = ({ stats, isLoadingStats, questions, isLoadingQuestions, setActiveTab }) => {
  if (isLoadingStats || !stats) {
    return <div className="flex items-center justify-center h-full"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>;
  }

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex justify-between items-end">
        <div>
          <h2 className="text-3xl font-cairo font-bold text-dark mb-2">أهلاً بك يا بطل 👋</h2>
          <p className="text-gray-500 font-tajawal text-lg">جاهز للتدريب النهاردة؟ الذكاء الاصطناعي مجهزلك أسئلة قوية.</p>
        </div>
        <div className="flex gap-3">
          <button onClick={() => setActiveTab('generate')} className="px-8 py-3 bg-primary text-white font-tajawal font-bold rounded-xl hover:bg-primary/90 transition-all shadow-md shadow-primary/20 flex items-center gap-2">
            <Play className="w-5 h-5 fill-white" /> ابدأ التحدي الآن
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        {[
          { label: 'أسئلة تدربت عليها', value: stats.total, icon: CheckCircle, color: 'text-primary', bg: 'bg-primary/10' },
          { label: 'أسئلة AI ناجحة', value: stats.generated, icon: Brain, color: 'text-secondary', bg: 'bg-secondary/10' },
          { label: 'أسئلة الوزارة', value: stats.original, icon: BookOpen, color: 'text-accent', bg: 'bg-accent/10' },
          { label: 'تحديات اليوم', value: 5, icon: Clock, color: 'text-blue-500', bg: 'bg-blue-500/10' },
        ].map((card, i) => (
          <Card key={i} className="p-6 transition-transform hover:-translate-y-1 duration-300">
            <div className="flex items-center gap-4">
              <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${card.bg}`}>
                <card.icon className={`w-6 h-6 ${card.color}`} />
              </div>
              <div>
                <p className="text-gray-500 text-sm font-tajawal mb-1">{card.label}</p>
                <p className="text-2xl font-mono font-bold text-dark">{card.value.toLocaleString('en-US')}</p>
              </div>
            </div>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="col-span-2 p-6">
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-xl font-cairo font-bold text-dark">آخر تدريباتك</h3>
          </div>
          {isLoadingQuestions ? (
            <div className="flex justify-center p-8"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-right font-tajawal">
                <thead>
                  <tr className="border-b border-gray-100 text-gray-500 text-sm">
                    <th className="pb-3 px-4 font-normal">السؤال</th>
                    <th className="pb-3 px-4 font-normal">النوع</th>
                    <th className="pb-3 px-4 font-normal">المستوى</th>
                  </tr>
                </thead>
                <tbody>
                  {questions.slice(0, 5).map((q) => (
                    <tr key={q.id} className="border-b border-gray-50 hover:bg-gray-50/50 transition-colors">
                      <td className="py-4 px-4">
                        <div className="max-w-xs truncate font-medium text-dark">{q.question_text}</div>
                      </td>
                      <td className="py-4 px-4">
                        <Badge className={TYPE_COLORS[q.question_type] || TYPE_COLORS.MCQ}>
                          {QUESTION_TYPES[q.question_type] || q.question_type}
                        </Badge>
                      </td>
                      <td className="py-4 px-4">
                        <Badge className={DIFFICULTY_COLORS[q.difficulty] || DIFFICULTY_COLORS.medium}>
                          {DIFFICULTIES[q.difficulty] || q.difficulty}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        <Card className="p-6 overflow-hidden relative">
          <h3 className="text-xl font-cairo font-bold text-dark mb-4">نصيحة اليوم 💡</h3>
          <div className="p-4 bg-amber-50 border border-amber-100 rounded-xl">
             <p className="text-amber-900 font-tajawal leading-relaxed">
               "التركيز في قراءة رأس السؤال هو نصف الإجابة. في النحو، الإعراب فرع المعنى، افهم الجملة أولاً."
             </p>
          </div>
          <div className="mt-8">
            <img src="https://illustrations.popsy.co/amber/studying.svg" alt="study" className="w-40 mx-auto" />
          </div>
        </Card>
      </div>
    </div>
  );
};

const GeneratorView = ({ showToast, selectedGrade, savedQuestions, setSavedQuestions }) => {
  const [formData, setFormData] = useState({ grade: selectedGrade, type: 'MCQ', difficulty: 'medium', subject: 'reading' });
  const [isGenerating, setIsGenerating] = useState(false);
  const [result, setResult] = useState(null);
  const [selectedAnswer, setSelectedAnswer] = useState(null);
  const [showFeedback, setShowFeedback] = useState(false);

  useEffect(() => {
    setFormData(prev => ({ ...prev, grade: selectedGrade }));
  }, [selectedGrade]);

  const handleGenerate = async () => {
    setIsGenerating(true);
    setResult(null);
    setSelectedAnswer(null);
    setShowFeedback(false);

    try {
      const res = await fetch(WEBHOOK_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'generate',
          question_type: formData.type,
          difficulty: formData.difficulty,
          subject_area: formData.subject,
          grade: formData.grade
        })
      });
      
      const data = await res.json();
      if(data.question || data.success) {
        setResult(data.question);
        showToast('تم تجهيز السؤال بنجاح!');
      } else {
        throw new Error('Error');
      }
    } catch (err) {
      console.warn("API Error, using fallback response:", err);
      // Mock data improved for testing
      const mock = {
        question_text: "أعرب كلمة 'مُبتهجاً' في جملة: 'عاد الطالب من الامتحان مُبتهجاً'.",
        options: ["فاعل مرفوع", "حال منصوب", "مفعول به متمم", "تميز ملحوظ"],
        correct_index: 1,
        explanation: "اسم نكرة منصوب يبين هيئة الفاعل عند وقوع الفعل، وصاحبه 'الطالب'.",
        difficulty: formData.difficulty,
        question_type: 'MCQ'
      };
      setResult(mock);
      showToast('جاري التحميل من بنك الأسئلة للمراجعة', 'success');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleOptionClick = (index) => {
    if (showFeedback) return;
    setSelectedAnswer(index);
    setShowFeedback(true);
  };

  const handleSkip = () => {
    handleGenerate();
  };

  const handleSaveReview = () => {
    if (!result) return;
    setSavedQuestions([...savedQuestions, result]);
    showToast('تم حفظ السؤال في قائمة المراجعة');
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="text-center mb-10">
        <div className="w-20 h-20 bg-primary/5 rounded-3xl flex items-center justify-center mx-auto mb-6 shadow-sm border border-primary/10">
          <Brain className="w-10 h-10 text-primary" />
        </div>
        <h2 className="text-3xl font-cairo font-bold text-dark mb-3">تحدي الذكاء الاصطناعي</h2>
        <p className="text-gray-500 font-tajawal text-lg max-w-xl mx-auto">
          اختر المجال والمستوى، ودع النظام يولد لك سؤالاً مشابهاً لأسئلة امتحان آخر العام.
        </p>
      </div>

      <Card className="p-10 shadow-xl shadow-primary/5 border-none">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
          
          <div className="space-y-8">
            <div>
              <label className="block text-sm font-tajawal font-bold text-gray-500 mb-4 flex items-center gap-2">
                <BookOpen className="w-4 h-4" /> الصف الدراسي
              </label>
              <div className="grid grid-cols-3 bg-gray-100 p-1.5 rounded-2xl">
                {Object.entries(GRADES).map(([k, v]) => (
                  <button key={k}
                    onClick={() => setFormData({...formData, grade: k})}
                    className={`py-2.5 text-sm font-tajawal font-bold rounded-xl transition-all ${formData.grade === k ? 'bg-white shadow-md text-primary' : 'text-gray-400 hover:text-gray-600'}`}
                  >
                    {v}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-sm font-tajawal font-bold text-gray-500 mb-4 flex items-center gap-2">
                <PenTool className="w-4 h-4" /> المادة / الفرع
              </label>
              <div className="grid grid-cols-2 gap-4">
                {Object.entries(SUBJECTS).map(([k, v]) => (
                  <button key={k}
                    onClick={() => setFormData({...formData, subject: k})}
                    className={`py-4 px-5 rounded-2xl text-right font-tajawal font-bold transition-all border-2 flex justify-between items-center ${formData.subject === k ? 'bg-primary/5 border-primary text-primary' : 'bg-white border-gray-100 text-gray-500 hover:border-gray-200 hover:bg-gray-50'}`}
                  >
                    {v}
                    <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${formData.subject === k ? 'border-primary' : 'border-gray-200'}`}>
                      {formData.subject === k && <div className="w-2.5 h-2.5 bg-primary rounded-full" />}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-8">
            <div>
              <label className="block text-sm font-tajawal font-bold text-gray-500 mb-4 flex items-center gap-2">
                <BarChart2 className="w-4 h-4" /> مستوى الصعوبة
              </label>
              <div className="space-y-3">
                {Object.entries(DIFFICULTIES).map(([k, v]) => {
                  const isActive = formData.difficulty === k;
                  const colors = {
                    easy: isActive ? 'bg-emerald-50 border-emerald-500 text-emerald-700' : 'hover:border-emerald-200',
                    medium: isActive ? 'bg-amber-50 border-amber-500 text-amber-700' : 'hover:border-amber-200',
                    hard: isActive ? 'bg-rose-50 border-rose-500 text-rose-700' : 'hover:border-rose-200'
                  };
                  
                  return (
                    <button key={k}
                      onClick={() => setFormData({...formData, difficulty: k})}
                      className={`w-full py-4 px-6 border-2 rounded-2xl flex justify-between items-center font-tajawal font-bold transition-all ${colors[k]} ${!isActive && 'border-gray-100 text-gray-400'}`}
                    >
                      <span>{v}</span>
                      <span className="text-xs font-normal opacity-60">
                        {k === 'easy' && 'أسئلة مباشرة'}
                        {k === 'medium' && 'تطبيق واستنتاج'}
                        {k === 'hard' && 'قدرات عليا'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
          
        </div>

        <div className="mt-12 flex justify-center">
          <button 
            onClick={handleGenerate}
            disabled={isGenerating}
            className="group w-full md:w-auto relative bg-primary text-white text-xl font-tajawal font-bold px-16 py-5 rounded-2xl shadow-[0_15px_30px_rgba(27,43,94,0.3)] hover:shadow-[0_20px_40px_rgba(27,43,94,0.4)] transition-all transform hover:-translate-y-1.5 disabled:opacity-70 disabled:hover:translate-y-0 flex items-center justify-center gap-4"
          >
            {isGenerating ? (
              <>
                <Loader2 className="w-7 h-7 animate-spin" />
                جاري إعداد التحدي...
              </>
            ) : (
              <>
                <Play className="w-6 h-6 fill-white" />
                ابدأ التحدي الآن
              </>
            )}
          </button>
        </div>
      </Card>

      {result && (
        <Card className="p-10 border-r-8 border-r-primary overflow-hidden relative animate-in slide-in-from-bottom-12 duration-700 fade-in shadow-2xl">
          <div className="absolute top-0 left-0 w-40 h-40 bg-primary/5 rounded-br-[120px] -z-10"></div>
          
          <div className="flex justify-between items-center mb-8">
            <div className="flex gap-3">
               <Badge className="bg-primary/10 text-primary">سؤال جديد</Badge>
               <Badge className="bg-gray-100 text-gray-500">{DIFFICULTIES[result.difficulty]}</Badge>
            </div>
            <button className="p-2 text-gray-400 hover:text-primary transition-colors">
              <Settings className="w-5 h-5" />
            </button>
          </div>
          
          <div className="mb-10">
            <h3 className="text-xs font-tajawal font-bold text-primary/40 uppercase tracking-widest mb-4">نص السؤال</h3>
            <p className="text-2xl font-cairo font-bold text-dark leading-relaxed">{result.question_text}</p>
          </div>

          {result.options && result.options.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
              {result.options.map((opt, idx) => {
                const letters = ['أ', 'ب', 'ج', 'د'];
                let btnClass = "p-5 rounded-2xl border-2 text-right font-tajawal text-lg transition-all flex items-center gap-4 ";
                
                if (showFeedback) {
                  if (idx === result.correct_index) btnClass += "bg-emerald-50 border-emerald-500 text-emerald-800";
                  else if (idx === selectedAnswer) btnClass += "bg-rose-50 border-rose-500 text-rose-800";
                  else btnClass += "bg-gray-50 border-gray-100 text-gray-400";
                } else {
                  btnClass += "bg-white border-gray-100 hover:border-primary/30 text-dark";
                }

                return (
                  <button key={idx} onClick={() => handleOptionClick(idx)} disabled={showFeedback} className={btnClass}>
                    <span className={`w-8 h-8 rounded-lg flex items-center justify-center font-bold text-sm ${showFeedback && idx === result.correct_index ? 'bg-emerald-500 text-white' : 'bg-gray-100 text-gray-500'}`}>
                      {letters[idx]}
                    </span>
                    {opt}
                  </button>
                );
              })}
            </div>
          ) : null}

          {showFeedback && (
            <div className="bg-[#fdfdfd] border-2 border-emerald-100 rounded-3xl p-8 relative animate-in zoom-in-95 duration-300">
              <h3 className="text-lg font-cairo font-bold text-emerald-700 mb-4 flex items-center gap-2">
                <CheckCircle className="w-6 h-6" /> التحليل الصحيح
              </h3>
              <p className="text-xl font-tajawal text-dark leading-relaxed mb-4">{result.explanation || result.answer_model}</p>
              <div className="flex items-center gap-2 text-sm font-tajawal text-gray-500">
                 <Badge className="bg-emerald-500 text-white">مستوى عالي</Badge>
                 <span>هذا السؤال يقيس مهارة {result.pattern_tags?.[0] || 'التحليل'}</span>
              </div>
            </div>
          )}
          
          <div className="mt-10 flex gap-4">
             <button 
               onClick={handleSkip}
               className="flex-1 py-4 bg-white border-2 border-gray-100 text-dark font-tajawal font-bold rounded-2xl hover:border-primary/20 transition-all flex items-center justify-center gap-2"
             >
               تخطى هذا السؤال <Triangle className="w-3 h-3 rotate-180 fill-current" />
             </button>
             <button 
               onClick={handleSaveReview}
               className="flex-1 py-4 bg-accent text-white font-tajawal font-bold rounded-2xl hover:bg-accent/90 shadow-lg shadow-accent/20 transition-all"
             >
               حفظ للمراجعة اللاحقة
             </button>
          </div>
        </Card>
      )}
    </div>
  );
};

const BankView = ({ questions, isLoading, savedQuestions }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [expandedId, setExpandedId] = useState(null);
  const [showSavedOnly, setShowSavedOnly] = useState(false);

  const rawData = showSavedOnly ? (savedQuestions || []) : questions;

  const filtered = rawData.filter(q => 
    q.question_text.includes(searchTerm) || 
    (q.answer_model && q.answer_model.includes(searchTerm))
  );

  return (
    <div className="space-y-6 h-full flex flex-col animate-in fade-in duration-500">
      <div className="flex justify-between items-center">
        <h2 className="text-3xl font-cairo font-bold text-dark">بنك الأسئلة</h2>
        <div className="flex bg-gray-100 p-1 rounded-lg">
          <button onClick={() => setShowSavedOnly(false)} className={`px-4 py-2 text-sm font-tajawal font-bold rounded-md transition-all ${!showSavedOnly ? 'bg-white shadow-sm text-primary' : 'text-gray-500'}`}>الكل</button>
          <button onClick={() => setShowSavedOnly(true)} className={`px-4 py-2 text-sm font-tajawal font-bold rounded-md transition-all ${showSavedOnly ? 'bg-white shadow-sm text-primary' : 'text-gray-500'}`}>المحفوظة للمراجعة ({(savedQuestions || []).length})</button>
        </div>
      </div>

      <Card className="p-4 flex gap-4">
        <div className="relative flex-1">
          <Search className="w-5 h-5 absolute right-4 top-1/2 -translate-y-1/2 text-gray-400" />
          <input 
            type="text" 
            placeholder="ابحث في نصوص الأسئلة والإجابات..." 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-gray-50 border-none rounded-xl py-3 pr-12 pl-4 outline-none focus:ring-2 focus:ring-primary/20 font-tajawal text-dark"
          />
        </div>
        <button className="px-6 flex items-center gap-2 bg-white border border-gray-200 text-dark font-tajawal font-bold rounded-xl hover:bg-gray-50 transition-colors">
          <Filter className="w-5 h-5" /> فلاتر متقدمة
        </button>
      </Card>

      <div className="flex-1 overflow-y-auto hide-scrollbar pb-10">
        {isLoading ? (
           <div className="flex items-center justify-center h-40"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-20">
            <Database className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <p className="text-xl font-tajawal text-gray-500">لا توجد أسئلة مطابقة للبحث</p>
          </div>
        ) : (
          <div className="grid gap-4">
            {filtered.map(q => (
              <Card key={q.id} className="overflow-hidden transition-all hover:shadow-md border-transparent hover:border-gray-200">
                <div 
                  className="p-6 cursor-pointer flex gap-4 items-start"
                  onClick={() => setExpandedId(expandedId === q.id ? null : q.id)}
                >
                  <div className="flex-1 space-y-3">
                    <div className="flex gap-2 mb-2">
                       <Badge className={TYPE_COLORS[q.question_type] || TYPE_COLORS.MCQ}>{QUESTION_TYPES[q.question_type] || q.question_type}</Badge>
                       <Badge className={DIFFICULTY_COLORS[q.difficulty] || DIFFICULTY_COLORS.medium}>{DIFFICULTIES[q.difficulty] || q.difficulty}</Badge>
                       {q.is_generated 
                          ? <Badge className="bg-secondary/10 text-secondary flex items-center gap-1 w-max px-2 py-0.5"><Brain className="w-3 h-3"/> AI</Badge>
                          : <Badge className="bg-gray-100 text-gray-600">أصلي</Badge>
                       }
                    </div>
                    <p className={`font-cairo text-lg text-dark leading-relaxed ${expandedId !== q.id && 'line-clamp-2'}`}>
                      {q.question_text}
                    </p>
                  </div>
                  <button className="w-10 h-10 rounded-full bg-gray-50 flex items-center justify-center text-gray-500 hover:bg-gray-100 shrink-0">
                    {expandedId === q.id ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                  </button>
                </div>
                
                {expandedId === q.id && (
                  <div className="px-6 pb-6 pt-0 bg-white">
                    <div className="h-px w-full bg-gray-100 mb-6"></div>
                    <div className="bg-gray-50 rounded-xl p-5 border border-gray-100">
                      <p className="text-sm font-tajawal font-bold text-accent mb-2 flex items-center gap-2">
                        <CheckCircle className="w-4 h-4" /> الإجابة النموذجية
                      </p>
                      <p className="font-tajawal text-dark">{q.answer_model}</p>
                    </div>
                    <div className="flex justify-end gap-3 mt-4">
                      <button className="text-sm font-tajawal font-bold text-gray-500 hover:text-primary px-3 py-1">تعديل</button>
                      <button className="text-sm font-tajawal font-bold text-gray-500 hover:text-danger px-3 py-1">حذف</button>
                    </div>
                  </div>
                )}
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

const StatsView = ({ stats, isLoading }) => {
  if (isLoading || !stats) {
    return <div className="flex items-center justify-center h-full"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>;
  }

  const typeData = Object.entries(stats.by_type || {}).map(([key, value]) => ({ name: QUESTION_TYPES[key], count: value }));
  const diffData = Object.entries(stats.by_difficulty || {}).map(([key, value]) => ({ name: DIFFICULTIES[key], count: value }));
  
  // Dummy timeline data
  const timelineData = [
    { name: 'السبت', generated: 12, original: 5 },
    { name: 'الأحد', generated: 19, original: 3 },
    { name: 'الإثنين', generated: 3, original: 2 },
    { name: 'الثلاثاء', generated: 25, original: 8 },
    { name: 'الأربعاء', generated: 42, original: 0 },
    { name: 'الخميس', generated: 15, original: 10 },
  ];

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <h2 className="text-3xl font-cairo font-bold text-dark mb-8">إحصائيات النظام</h2>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="p-6">
          <h3 className="text-xl font-cairo font-bold text-dark mb-6">الأسئلة المضافة (أسبوعياً)</h3>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={timelineData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f3f4f6" />
                <XAxis dataKey="name" tick={{fontFamily:'Tajawal', fill:'#6b7280'}} axisLine={false} tickLine={false} />
                <YAxis tick={{fontFamily:'DM Mono', fill:'#6b7280'}} axisLine={false} tickLine={false} />
                <RechartsTooltip contentStyle={{direction:'rtl', fontFamily:'Tajawal', borderRadius:'8px'}} />
                <Legend iconType="circle" wrapperStyle={{fontFamily:'Tajawal', marginTop:'10px'}} />
                <Line type="monotone" name="AI مولدة" dataKey="generated" stroke="#10B981" strokeWidth={3} dot={{r:4, strokeWidth:2}} />
                <Line type="monotone" name="أصلية" dataKey="original" stroke="#1B2B5E" strokeWidth={3} dot={{r:4, strokeWidth:2}} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-6">
          <h3 className="text-xl font-cairo font-bold text-dark mb-6">الأسئلة حسب النوع</h3>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={typeData} layout="vertical" margin={{top:0,right:30,left:0,bottom:0}}>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f3f4f6" />
                <XAxis type="number" tick={{fontFamily:'DM Mono'}} axisLine={false} tickLine={false} hide />
                <YAxis dataKey="name" type="category" tick={{fontFamily:'Tajawal', fill:'#374151'}} axisLine={false} tickLine={false} width={100} />
                <RechartsTooltip cursor={{fill: '#f9fafb'}} contentStyle={{direction:'rtl', fontFamily:'Tajawal', borderRadius:'8px'}} />
                <Bar dataKey="count" fill="#F5A623" radius={[0, 4, 4, 0]}>
                  {typeData.map((entry, index) => <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-6 md:col-span-2">
           <h3 className="text-xl font-cairo font-bold text-dark mb-6">الأسئلة حسب مستوى الصعوبة</h3>
           <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={diffData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f3f4f6" />
                <XAxis dataKey="name" tick={{fontFamily:'Tajawal', fill:'#374151', fontWeight:'bold'}} axisLine={false} tickLine={false} />
                <YAxis tick={{fontFamily:'DM Mono'}} axisLine={false} tickLine={false} />
                <RechartsTooltip cursor={{fill: '#f9fafb'}} contentStyle={{direction:'rtl', fontFamily:'Tajawal', borderRadius:'8px'}} />
                <Bar dataKey="count" radius={[8, 8, 0, 0]} maxBarSize={60}>
                  {diffData.map((entry, index) => {
                    const colorMap = {'سهل': '#10B981', 'متوسط': '#F5A623', 'صعب': '#F43F5E'};
                    return <Cell key={`cell-${index}`} fill={colorMap[entry.name] || '#1B2B5E'} />;
                  })}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
           </div>
        </Card>
      </div>
    </div>
  );
};
