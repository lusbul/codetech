'use strict';
window.STRUCTURE_DEMOS = [
{
 id:'playlist', title:'Плейлист', name:'Список і черга', goal:'Поставте «Ехо» другим у плейлисті. Потім додайте той самий трек у кінець черги й відтворіть наступний трек.',
 rule:'Список дає доступ за індексом. Черга задає правило обслуговування: додаємо в кінець, забираємо з початку. Масив або список може бути однією з реалізацій черги.',
 question:'Чому «Ехо» в плейлисті стало другим, але в черзі не зазвучало першим?',
 initial:{list:['Сигнал','Орбіта','Пульс'],queue:['Сигнал','Орбіта','Пульс'],playing:null},
 actions:[
  {id:'insert',label:'Вставити «Ехо» другим', side:'list', run:s=>{if(s.list.includes('Ехо'))return '«Ехо» уже вставлено.';s.list.splice(1,0,'Ехо');return '«Ехо» стало другим (індекс 1). «Орбіта» й «Пульс» зсунулися на одну позицію.';}},
  {id:'end',label:'Додати «Ехо» в кінець', side:'queue', run:s=>{if(s.queue.includes('Ехо')||s.playing==='Ехо')return '«Ехо» уже додано.';s.queue.push('Ехо');return '«Ехо» в кінці. Перший трек поки не змінився.';}},
  {id:'next',label:'▶ Відтворити наступний', side:'queue', run:s=>{if(!s.queue.length)return 'Черга порожня.';s.playing=s.queue.shift();return 'З початку черги вийшов трек «'+s.playing+'».';}}
 ],
 done:(s,h)=>s.list[1]==='Ехо'&&h.some((e,i)=>e.id==='end'&&e.changed&&h.slice(i+1).some(f=>f.id==='next'&&f.changed)),
 expect:'A X B C\nA\nB C X',
 py:`from collections import deque
playlist = ["A", "B", "C"]
playlist.insert(1, "X")
print(*playlist)
queue = deque(["A", "B", "C"])
queue.append("X")
print(queue.popleft())
print(*queue)`,
 js:`const playlist = ["A", "B", "C"];
playlist.splice(1, 0, "X");
console.log(playlist.join(" "));
const queue = ["A", "B", "C"];
queue.push("X");
console.log(queue.shift());
console.log(queue.join(" "));`,
 cpp:`#include <iostream>
#include <queue>
#include <string>
#include <vector>
int main() {
    std::vector<std::string> playlist{"A", "B", "C"};
    playlist.insert(playlist.begin()+1, "X");
    for (auto& s : playlist) std::cout << s << ' ';
    std::cout << '\\n';
    std::queue<std::string> queue;
    for (auto s : {"A", "B", "C", "X"}) queue.push(s);
    std::cout << queue.front() << '\\n';
    queue.pop();
    while (!queue.empty()) {
        std::cout << queue.front() << ' ';
        queue.pop();
    }
    std::cout << '\\n';
}`
},
{
 id:'linked', title:'Зв’язний список', name:'Вставка між вузлами', goal:'Вставте вузол X після B. Потім пройдіть від A до X за стрілками.',
 rule:'Кожен вузол зберігає дані та посилання на наступний. При вставці після відомого вузла змінюємо зв’язки; щоб знайти вузол, ідемо за стрілками.',
 question:'Які два посилання потрібні, щоб після вставки не загубити C?',
 initial:{items:['A','B','C'],at:'A'},
 actions:[
  {id:'insert',label:'Вставити X після B',run:s=>{if(s.items.includes('X'))return 'Вузол X уже є.';s.items.splice(s.items.indexOf('B')+1,0,'X');return 'Тепер B → X, а X → C. Решта вузлів не зсувається в пам’яті.';}},
  {id:'advance',label:'Крок за стрілкою',run:s=>{const j=s.items.indexOf(s.at)+1;if(j===s.items.length)return 'Далі посилання немає.';s.at=s.items[j];return 'Поточний вузол: '+s.at+'.';}},
  {id:'head',label:'До початку A',run:s=>{s.at='A';return 'Знову біля голови списку.';}}
 ],done:s=>s.at==='X',expect:'A B X C',
 py:`class Node:
    def __init__(self, value, next_node=None):
        self.value = value
        self.next = next_node
head = Node("A", Node("B", Node("C")))
b = head.next
b.next = Node("X", b.next)
out = []
cursor = head
while cursor is not None:
    out.append(cursor.value)
    cursor = cursor.next
print(*out)`,
 js:`const head = {value: "A", next: {value: "B",
  next: {value: "C", next: null}}};
const b = head.next;
b.next = {value: "X", next: b.next};
const out = [];
for (let p = head; p; p = p.next) out.push(p.value);
console.log(out.join(" "));`,
 cpp:`#include <iostream>
struct Node { char value; Node* next; };
int main() {
    Node c{'C', nullptr}, b{'B', &c}, head{'A', &b};
    Node x{'X', b.next};
    b.next = &x;
    for (Node* p=&head; p; p=p->next) std::cout << p->value << ' ';
    std::cout << '\\n';
}`
},
{
 id:'stack',title:'Стек',name:'Скасування дій',goal:'Застосуйте «Обрізка», потім «Титр» і скасуйте одну дію.',
 rule:'Стек працює за правилом LIFO: останнє додане знімаємо першим. Кнопка «Скасувати» забирає тільки вершину.',
 question:'Яка дія лишилася після скасування і чому?',
 initial:{items:[],undone:null},
 actions:[
  {id:'crop',label:'Додати обрізку',run:s=>{if(s.items.length>=6)return 'Стек заповнений у цьому досліді.';s.items.push('Обрізка');return 'Обрізка тепер на вершині.';}},
  {id:'caption',label:'Додати титр',run:s=>{if(s.items.length>=6)return 'Стек заповнений у цьому досліді.';s.items.push('Титр');return 'Титр тепер на вершині.';}},
  {id:'undo',label:'Скасувати останнє',run:s=>{if(!s.items.length)return 'Немає дій для скасування.';s.undone=s.items.pop();return 'Скасовано: '+s.undone+'.';}}
 ],done:s=>s.undone==='Титр'&&s.items.length===1&&s.items[0]==='Обрізка',expect:'Title\nCrop',
 py:`history = []
history.append("Crop")
history.append("Title")
print(history.pop())
print(history[-1])`,
 js:`const history = [];
history.push("Crop");
history.push("Title");
console.log(history.pop());
console.log(history[history.length - 1]);`,
 cpp:`#include <iostream>
#include <stack>
#include <string>
int main() {
    std::stack<std::string> history;
    history.push("Crop");
    history.push("Title");
    std::cout << history.top() << '\\n';
    history.pop();
    std::cout << history.top() << '\\n';
}`
},
{
 id:'set',title:'Множина',name:'Позначки без повторів',goal:'Спробуйте додати наявну позначку «Рок», а потім нову «Поп».',
 rule:'Множина зберігає унікальні елементи, а не кількість повторень. Позиція елемента тут не використовується.',
 question:'Яку інформацію вже не можна відновити з множини: наявність чи кількість повторів?',
 initial:{items:['Рок','Джаз'],tried:false,mark:null},
 actions:[
  {id:'duplicate',label:'Додати «Рок»',run:s=>{s.tried=true;s.mark='Рок';return '«Рок» уже є. У множині лишається один такий елемент.';}},
  {id:'new',label:'Додати «Поп»',run:s=>{if(!s.items.includes('Поп'))s.items.push('Поп');s.mark='Поп';return '«Поп» тепер є у множині.';}}
 ],done:s=>s.tried&&s.items.includes('Поп'),expect:'2\n3',
 py:`tags = {"rock", "jazz"}
tags.add("rock")
print(len(tags))
tags.add("pop")
print(len(tags))`,
 js:`const tags = new Set(["rock", "jazz"]);
tags.add("rock");
console.log(tags.size);
tags.add("pop");
console.log(tags.size);`,
 cpp:`#include <iostream>
#include <string>
#include <unordered_set>
int main() {
    std::unordered_set<std::string> tags{"rock", "jazz"};
    tags.insert("rock");
    std::cout << tags.size() << '\\n';
    tags.insert("pop");
    std::cout << tags.size() << '\\n';
}`
},
{
 id:'map',title:'Словник',name:'Підрахунок прослуховувань',goal:'Додайте одне прослуховування «Ехо» й перевірте лічильник цього треку.',
 rule:'У словнику шукаємо за ключем, а не за індексом. Ключ «Ехо» залишається той самий; змінюється його значення.',
 question:'Що є ключем і що є значенням у цьому досліді?',
 initial:{items:[['Ехо',1],['Пульс',2]],mark:null,found:null},
 actions:[
  {id:'inc',label:'Зарахувати «Ехо»',run:s=>{s.items[0][1]++;s.mark='Ехо';s.found=null;return 'У ключа «Ехо» тепер значення '+s.items[0][1]+'.';}},
  {id:'get',label:'Знайти «Ехо»',run:s=>{s.mark='Ехо';s.found=s.items[0][1];return 'Знайдено «Ехо»: '+s.found+' прослуховування.';}},
  {id:'missing',label:'Знайти «Орбіта»',run:s=>{s.mark='Орбіта';s.found=null;return 'Ключа «Орбіта» немає.';}}
 ],done:s=>s.found===2&&s.items[0][1]===2,expect:'2\n0',
 py:`plays = {"echo": 1, "pulse": 2}
plays["echo"] = plays.get("echo", 0) + 1
print(plays["echo"])
print(plays.get("orbit", 0))`,
 js:`const plays = new Map([["echo", 1], ["pulse", 2]]);
plays.set("echo", (plays.get("echo") ?? 0) + 1);
console.log(plays.get("echo"));
console.log(plays.get("orbit") ?? 0);`,
 cpp:`#include <iostream>
#include <string>
#include <unordered_map>
int main() {
    std::unordered_map<std::string, int> plays{{"echo",1},{"pulse",2}};
    ++plays["echo"];
    std::cout << plays.at("echo") << '\\n';
    auto it=plays.find("orbit");
    std::cout << (it==plays.end() ? 0 : it->second) << '\\n';
}`
},
{
 id:'hash',title:'Хеш-таблиця',name:'Два ключі в одній комірці',goal:'Додайте ключі 2 і 5, а потім знайдіть 5.',
 rule:'В навчальній моделі номер комірки дорівнює k % 3. Різні ключі можуть дати однаковий номер. При пошуку всередині комірки перевіряємо сам ключ. Це не схема внутрішньої реалізації вбудованих контейнерів.',
 question:'Чому однаковий номер комірки ще не доводить, що ключі однакові?',
 initial:{buckets:[[],[],[]],key:null,found:false},
 actions:[
  ...[2,5,4].map(k=>({id:'add'+k,label:'Додати '+k,run:s=>{s.key=k;s.found=false;const bucket=s.buckets[k%3];if(!bucket.includes(k))bucket.push(k);return k+' % 3 = '+k%3+(bucket.length>1?'. У комірці кілька ключів: це колізія.':'. Ключ у комірці '+k%3+'.');}})),
  {id:'find',label:'Знайти 5',run:s=>{s.key=5;s.found=s.buckets[2].includes(5);return s.found?'Ключ 5 знайдено в комірці 2.':'У комірці 2 немає ключа 5.';}}
 ],done:s=>s.found&&s.buckets[2].includes(2),expect:'2 5\ntrue',
 py:`buckets = [[], [], []]
for key in [2, 5]:
    buckets[key % 3].append(key)
print(*buckets[2])
print(str(5 in buckets[5 % 3]).lower())`,
 js:`const buckets = [[], [], []];
for (const key of [2, 5]) buckets[key % 3].push(key);
console.log(buckets[2].join(" "));
console.log(buckets[5 % 3].includes(5));`,
 cpp:`#include <algorithm>
#include <iostream>
#include <vector>
int main() {
    std::vector<std::vector<int>> buckets(3);
    for (int key : {2,5}) buckets[key%3].push_back(key);
    for (int key : buckets[2]) std::cout << key << ' ';
    auto& b = buckets[5%3];
    std::cout << '\\n' << std::boolalpha
              << (std::find(b.begin(), b.end(), 5)!=b.end()) << '\\n';
}`
},
{
 id:'tree',title:'Дерево',name:'Папки й вкладеність',goal:'Додайте «Мікси» до папки «Музика» й відкрийте шлях до неї.',
 rule:'В укоріненому дереві кожен вузол, крім кореня, має одного батька. Від кореня до папки існує єдиний шлях.',
 question:'Чому у папки «Мікси» на цій схемі лише один безпосередній батько?',
 initial:{added:false,path:false},
 actions:[
  {id:'add',label:'Додати «Мікси» до «Музика»',run:s=>{s.added=true;return '«Мікси» стали дочірнім вузлом «Музика».';}},
  {id:'path',label:'Показати шлях до «Мікси»',run:s=>{if(!s.added)return 'Спочатку створіть папку.';s.path=true;return 'Проєкт → Музика → Мікси.';}}
 ],done:s=>s.path,expect:'Project / Music / Mixes',
 py:`tree = {"Project": ["Music", "Video"],
        "Music": ["Tracks"], "Video": [], "Tracks": []}
tree["Music"].append("Mixes")
tree["Mixes"] = []
def find(node, target, path):
    path = path + [node]
    if node == target:
        return path
    for child in tree[node]:
        result = find(child, target, path)
        if result:
            return result
print(" / ".join(find("Project", "Mixes", [])))`,
 js:`const tree = {Project:["Music","Video"], Music:["Tracks"],
              Video:[], Tracks:[]};
tree.Music.push("Mixes");
tree.Mixes = [];
function find(node, target, path = []) {
  const next = [...path, node];
  if (node === target) return next;
  for (const child of tree[node]) {
    const result = find(child, target, next);
    if (result) return result;
  }
}
console.log(find("Project", "Mixes").join(" / "));`,
 cpp:`#include <iostream>
#include <string>
#include <unordered_map>
#include <vector>
using Tree=std::unordered_map<std::string,std::vector<std::string>>;
bool find(const Tree& t,const std::string& n,const std::string& target,
          std::vector<std::string>& path){
    path.push_back(n);
    if(n==target) return true;
    for(auto& c:t.at(n)) if(find(t,c,target,path)) return true;
    path.pop_back();
    return false;
}
int main(){
    Tree t{{"Project",{"Music","Video"}},{"Music",{"Tracks"}},
          {"Video",{}},{"Tracks",{}}};
    t["Music"].push_back("Mixes");
    t["Mixes"]={};
    std::vector<std::string> path;
    if(find(t,"Project","Mixes",path)){
        for(size_t i=0;i<path.size();++i)
            std::cout<<(i?" / ":"")<<path[i];
        std::cout<<'\\n';
    }
}`
},
{
 id:'graph',title:'Граф',name:'Зв’язки між кімнатами',goal:'Додайте перехід A—C і визначте сусідів A.',
 rule:'У неорієнтованому графі зв’язок A—C іде в обидва боки. На відміну від дерева, граф може містити цикл.',
 question:'Чому після додавання A—C ця схема вже не є деревом?',
 initial:{added:false,found:false},
 actions:[
  {id:'add',label:'З’єднати A і C',run:s=>{s.added=true;s.found=false;return 'Додано ребро A—C. З’явився цикл A—B—C—A.';}},
  {id:'find',label:'Показати сусідів A',run:s=>{s.found=true;return s.added?'Сусіди A: B та C.':'Сусід A: B.';}}
 ],done:s=>s.added&&s.found,expect:'B C\nA B',
 py:`rooms = {"A": ["B"], "B": ["A", "C"], "C": ["B"]}
rooms["A"].append("C")
rooms["C"].append("A")
print(*sorted(rooms["A"]))
print(*sorted(rooms["C"]))`,
 js:`const rooms = {A:["B"], B:["A","C"], C:["B"]};
rooms.A.push("C");
rooms.C.push("A");
console.log([...rooms.A].sort().join(" "));
console.log([...rooms.C].sort().join(" "));`,
 cpp:`#include <algorithm>
#include <iostream>
#include <map>
#include <vector>
int main() {
    std::map<char,std::vector<char>> rooms{{'A',{'B'}},
        {'B',{'A','C'}},{'C',{'B'}}};
    rooms['A'].push_back('C');
    rooms['C'].push_back('A');
    for(char key:{'A','C'}){
        auto neighbors=rooms[key];
        std::sort(neighbors.begin(),neighbors.end());
        for(char n:neighbors) std::cout << n << ' ';
        std::cout << '\\n';
    }
}`
}
];
