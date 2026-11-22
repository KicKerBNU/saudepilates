import SwiftUI

#if DEBUG
enum AppStoreScreenshotMode {
    static var page: Int? {
        let args = ProcessInfo.processInfo.arguments
        guard let flagIndex = args.firstIndex(of: "-AppStoreScreenshot"),
              flagIndex + 1 < args.count,
              let page = Int(args[flagIndex + 1]) else {
            return nil
        }
        return page
    }
}

enum AppStorePreviewMode {
    static var index: Int? {
        let args = ProcessInfo.processInfo.arguments
        guard let flagIndex = args.firstIndex(of: "-AppStorePreview"),
              flagIndex + 1 < args.count,
              let index = Int(args[flagIndex + 1]) else {
            return nil
        }
        return index
    }

    static func pages(for previewIndex: Int) -> [Int] {
        switch previewIndex {
        case 0: return [0, 1, 3, 4]
        case 1: return [5, 6, 7, 2]
        case 2: return [8, 9, 2, 1]
        default: return [0, 1, 2]
        }
    }
}

struct AppStorePreviewPlayer: View {
    let previewIndex: Int
    @State private var step = 0
    private let timer = Timer.publish(every: 4, on: .main, in: .common).autoconnect()

    private var pages: [Int] { AppStorePreviewMode.pages(for: previewIndex) }

    var body: some View {
        AppStoreScreenshotRouter(page: pages[step % pages.count])
            .onReceive(timer) { _ in
                withAnimation(.easeInOut(duration: 0.35)) {
                    step += 1
                }
            }
    }
}

struct AppStoreScreenshotRouter: View {
    let page: Int

    var body: some View {
        switch page {
        case 0: LoginScreenshotView()
        case 1: DashboardScreenshotView()
        case 2: ScheduleScreenshotView()
        case 3: StudentsScreenshotView()
        case 4: ProfessorsScreenshotView()
        case 5: PaymentRegistrationScreenshotView()
        case 6: MonthlyPaymentsScreenshotView()
        case 7: PaymentVisualizationScreenshotView()
        case 8: PeopleHubScreenshotView()
        case 9: PlansScreenshotView()
        default: LoginScreenshotView()
        }
    }
}

private struct LoginScreenshotView: View {
    @State private var email = "admin@academia.com"
    @State private var password = "••••••••"

    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(spacing: 28) {
                    AuthBrandHeader()

                    AuthGroupedSection(title: "Conta") {
                        TextField("Email", text: $email)
                            .textInputAutocapitalization(.never)
                            .keyboardType(.emailAddress)
                            .padding(.horizontal, 16)
                            .padding(.vertical, 12)

                        AuthFieldDivider()

                        SecureField("Senha", text: $password)
                            .padding(.horizontal, 16)
                            .padding(.vertical, 12)
                    }

                    Text("Entrar")
                        .font(.headline)
                        .frame(maxWidth: .infinity)
                        .padding(.vertical, 14)
                        .foregroundStyle(.white)
                        .background(BrandColors.indigo)
                        .clipShape(RoundedRectangle(cornerRadius: 12, style: .continuous))

                    Text("Criar conta da empresa")
                        .font(.subheadline.weight(.medium))
                        .foregroundStyle(BrandColors.indigo)

                    Text("v1.1.0")
                        .font(.caption)
                        .foregroundStyle(.tertiary)
                }
                .padding(.horizontal, 20)
                .padding(.vertical, 24)
            }
            .background(Color(uiColor: .systemGroupedBackground))
            .navigationBarHidden(true)
        }
    }
}

private struct DashboardScreenshotView: View {
    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(alignment: .leading, spacing: 16) {
                    Text("Academia Dani Pilates")
                        .font(.title2.bold())
                    Text("v1.1.0")
                        .font(.footnote)
                        .foregroundStyle(.secondary)

                    LazyVGrid(columns: [GridItem(.flexible()), GridItem(.flexible())], spacing: 12) {
                        StatCard(title: "Alunos ativos", value: "48", color: .indigo)
                        StatCard(title: "Professores", value: "6", color: .green)
                        StatCard(title: "Receita do mês", value: "R$ 12.450", color: .blue)
                        StatCard(title: "Planos", value: "4", color: .orange)
                    }

                    VStack(spacing: 10) {
                        QuickActionRow(title: "Registrar pagamento", icon: "plus.circle.fill")
                        QuickActionRow(title: "Pagamentos do mês", icon: "calendar")
                        QuickActionRow(title: "Pagamentos de professores", icon: "person.crop.circle.badge.checkmark")
                        QuickActionRow(title: "Agenda", icon: "calendar.badge.clock")
                    }
                }
                .padding()
            }
            .navigationTitle("Dashboard")
        }
        .safeAreaInset(edge: .bottom) { screenshotTabBar(selected: 0) }
    }
}

private struct ScheduleScreenshotView: View {
    var body: some View {
        NavigationStack {
            List {
                Section {
                    LabeledContent("Professor", value: "Dani Silva")
                    LabeledContent("Data", value: "05/06/2026")
                }
                Section {
                    scheduleRow(name: "Maria Oliveira", time: "08:00")
                    scheduleRow(name: "João Santos", time: "09:00")
                    scheduleRow(name: "Ana Costa", time: "10:00")
                    scheduleRow(name: "Pedro Lima", time: "11:00")
                }
            }
            .navigationTitle("Agenda")
            .toolbar {
                ToolbarItem(placement: .primaryAction) { Image(systemName: "plus") }
            }
        }
        .safeAreaInset(edge: .bottom) { screenshotTabBar(selected: 3) }
    }

    private func scheduleRow(name: String, time: String) -> some View {
        VStack(alignment: .leading) {
            Text(name).font(.headline)
            Text(time).font(.caption).foregroundStyle(.secondary)
        }
    }
}

private struct StudentsScreenshotView: View {
    var body: some View {
        NavigationStack {
            List {
                Picker("Status", selection: .constant(false)) {
                    Text("Ativos").tag(false)
                    Text("Inativos").tag(true)
                }
                .pickerStyle(.segmented)
                .listRowSeparator(.hidden)

                personRow(name: "Maria Oliveira", subtitle: "Plano Mensal · Dani Silva", amount: "R$ 280")
                personRow(name: "João Santos", subtitle: "Plano Trimestral · Rodízio", amount: "R$ 750")
                personRow(name: "Ana Costa", subtitle: "Plano Mensal · Dani Silva", amount: "R$ 280")
                personRow(name: "Pedro Lima", subtitle: "Plano Semestral · Carla Mendes", amount: "R$ 1.500")
                personRow(name: "Juliana Rocha", subtitle: "Plano Mensal · Dani Silva", amount: "R$ 280")
            }
            .navigationTitle("Alunos")
            .searchable(text: .constant(""), prompt: "Buscar aluno")
            .toolbar {
                ToolbarItem(placement: .primaryAction) { Image(systemName: "plus") }
            }
        }
        .safeAreaInset(edge: .bottom) { screenshotTabBar(selected: 1) }
    }
}

private struct ProfessorsScreenshotView: View {
    var body: some View {
        NavigationStack {
            List {
                Picker("Status", selection: .constant(false)) {
                    Text("Ativos").tag(false)
                    Text("Inativos").tag(true)
                }
                .pickerStyle(.segmented)

                personRow(name: "Dani Silva", subtitle: "12 alunos ativos", amount: "40%")
                personRow(name: "Carla Mendes", subtitle: "8 alunos ativos", amount: "40%")
                personRow(name: "Rafael Souza", subtitle: "6 alunos ativos", amount: "35%")
                personRow(name: "Patrícia Lima", subtitle: "5 alunos ativos", amount: "40%")
            }
            .navigationTitle("Professores")
            .searchable(text: .constant(""), prompt: "Buscar professor")
            .toolbar {
                ToolbarItem(placement: .primaryAction) { Image(systemName: "plus") }
            }
        }
        .safeAreaInset(edge: .bottom) { screenshotTabBar(selected: 1) }
    }
}

private struct PaymentRegistrationScreenshotView: View {
    var body: some View {
        NavigationStack {
            List {
                Section {
                    LabeledContent("Aluno", value: "Maria Oliveira")
                }
                Section("Detalhes") {
                    LabeledContent("Plano", value: "Mensal")
                    LabeledContent("Professor", value: "Dani Silva")
                }
                Section("Pagamento") {
                    LabeledContent("Data", value: "05/06/2026")
                    LabeledContent("Período", value: "Trimestral (3 meses)")
                    LabeledContent("Valor original", value: "R$ 840,00")
                    LabeledContent("Desconto", value: "3%")
                    LabeledContent("Valor final", value: "R$ 814,80")
                    LabeledContent("Comissão professor", value: "R$ 325,92")
                }
                Section {
                    Text("Registrar pagamento")
                        .frame(maxWidth: .infinity)
                        .foregroundStyle(.white)
                        .padding(.vertical, 8)
                        .listRowBackground(BrandColors.indigo)
                }
            }
            .navigationTitle("Registrar pagamento")
        }
        .safeAreaInset(edge: .bottom) { screenshotTabBar(selected: 2) }
    }
}

private struct MonthlyPaymentsScreenshotView: View {
    var body: some View {
        NavigationStack {
            List {
                Section {
                    LabeledContent("Mês", value: "Junho")
                    LabeledContent("Ano", value: "2026")
                }
                Section("Resumo") {
                    LabeledContent("Total recebido", value: "R$ 12.450,00")
                    LabeledContent("Pagamentos", value: "42")
                }
                Section("Lista") {
                    paymentRow(name: "Maria Oliveira", date: "02/06/2026", amount: "R$ 280,00")
                    paymentRow(name: "João Santos", date: "03/06/2026", amount: "R$ 750,00")
                    paymentRow(name: "Ana Costa", date: "04/06/2026", amount: "R$ 280,00")
                    paymentRow(name: "Pedro Lima", date: "05/06/2026", amount: "R$ 500,00")
                }
            }
            .navigationTitle("Pagamentos do mês")
        }
        .safeAreaInset(edge: .bottom) { screenshotTabBar(selected: 2) }
    }
}

private struct PaymentVisualizationScreenshotView: View {
    private let bars: [(String, Double)] = [
        ("Jan/26", 9800), ("Fev/26", 10200), ("Mar/26", 11000),
        ("Abr/26", 10800), ("Mai/26", 12100), ("Jun/26", 12450)
    ]
    private let maxValue: Double = 12450

    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(alignment: .leading, spacing: 16) {
                    VStack(alignment: .leading, spacing: 12) {
                        HStack(alignment: .bottom, spacing: 10) {
                            ForEach(bars, id: \.0) { month, total in
                                VStack(spacing: 6) {
                                    RoundedRectangle(cornerRadius: 6, style: .continuous)
                                        .fill(BrandColors.indigo)
                                        .frame(height: CGFloat(total / maxValue) * 160)
                                    Text(month)
                                        .font(.caption2)
                                        .foregroundStyle(.secondary)
                                }
                                .frame(maxWidth: .infinity)
                            }
                        }
                        .frame(height: 200, alignment: .bottom)
                    }
                    .padding()
                    .background(Color(.secondarySystemBackground))
                    .clipShape(RoundedRectangle(cornerRadius: 16))

                    Text("Total geral: R$ 66.350,00")
                        .font(.headline)
                }
                .padding()
            }
            .navigationTitle("Visualização")
        }
        .safeAreaInset(edge: .bottom) { screenshotTabBar(selected: 2) }
    }
}

private struct PeopleHubScreenshotView: View {
    var body: some View {
        NavigationStack {
            List {
                Section("Planos") {
                    hubRow(title: "Gerenciar planos", subtitle: "4 planos cadastrados", icon: "list.bullet.rectangle")
                }
                Section("Equipe") {
                    hubRow(title: "Professores", subtitle: "6 ativos", icon: "person.crop.circle")
                    hubRow(title: "Alunos", subtitle: "48 ativos", icon: "person.3")
                }
            }
            .navigationTitle("Pessoas")
        }
        .safeAreaInset(edge: .bottom) { screenshotTabBar(selected: 1) }
    }
}

private struct PlansScreenshotView: View {
    var body: some View {
        NavigationStack {
            List {
                planRow(title: "Mensal", price: "R$ 280,00", sessions: "8 aulas/mês")
                planRow(title: "Trimestral", price: "R$ 750,00", sessions: "24 aulas")
                planRow(title: "Semestral", price: "R$ 1.500,00", sessions: "48 aulas")
                planRow(title: "Anual", price: "R$ 2.800,00", sessions: "96 aulas")
            }
            .navigationTitle("Planos")
            .toolbar {
                ToolbarItem(placement: .primaryAction) { Image(systemName: "plus") }
            }
        }
        .safeAreaInset(edge: .bottom) { screenshotTabBar(selected: 1) }
    }
}

// MARK: - Shared rows

private func personRow(name: String, subtitle: String, amount: String) -> some View {
    HStack {
        VStack(alignment: .leading, spacing: 4) {
            Text(name).font(.headline)
            Text(subtitle).font(.caption).foregroundStyle(.secondary)
        }
        Spacer()
        Text(amount).font(.subheadline.weight(.semibold)).foregroundStyle(BrandColors.indigo)
    }
}

private func paymentRow(name: String, date: String, amount: String) -> some View {
    HStack {
        VStack(alignment: .leading) {
            Text(name).font(.headline)
            Text(date).font(.caption).foregroundStyle(.secondary)
        }
        Spacer()
        Text(amount)
        Image(systemName: "trash").foregroundStyle(.red)
    }
}

private func hubRow(title: String, subtitle: String, icon: String) -> some View {
    HStack(spacing: 12) {
        Image(systemName: icon)
            .font(.title3)
            .foregroundStyle(BrandColors.indigo)
            .frame(width: 32)
        VStack(alignment: .leading, spacing: 2) {
            Text(title).font(.headline)
            Text(subtitle).font(.caption).foregroundStyle(.secondary)
        }
        Spacer()
        Image(systemName: "chevron.right").foregroundStyle(.secondary)
    }
    .padding(.vertical, 4)
}

private func planRow(title: String, price: String, sessions: String) -> some View {
    VStack(alignment: .leading, spacing: 4) {
        Text(title).font(.headline)
        Text(sessions).font(.caption).foregroundStyle(.secondary)
        Text(price).font(.subheadline.weight(.semibold)).foregroundStyle(BrandColors.indigo)
    }
    .padding(.vertical, 4)
}

private func screenshotTabBar(selected: Int) -> some View {
    HStack {
        tabItem(title: "Início", icon: "house.fill", isSelected: selected == 0)
        tabItem(title: "Pessoas", icon: "person.2.fill", isSelected: selected == 1)
        tabItem(title: "Pagamentos", icon: "creditcard.fill", isSelected: selected == 2)
        tabItem(title: "Mais", icon: "ellipsis.circle.fill", isSelected: selected == 3)
    }
    .font(.caption2)
    .padding(.top, 8)
    .padding(.bottom, 4)
    .background(.bar)
}

private func tabItem(title: String, icon: String, isSelected: Bool) -> some View {
    VStack(spacing: 4) {
        Image(systemName: icon)
        Text(title)
    }
    .frame(maxWidth: .infinity)
    .foregroundStyle(isSelected ? BrandColors.indigo : .secondary)
}
#endif
